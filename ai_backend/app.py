"""
QA Test Automation AI Core Service

This module implements the core AI functionality for:
1. Generating BDD test cases from acceptance criteria
2. Generating hierarchical module/suite/test case structures
"""

import json
import logging
import os
from typing import Dict, List, Optional, Union

from openai import OpenAI
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="QA Test Automation AI Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = OpenAI(api_key = os.getenv("OPENAI_API_KEY"))
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4o-mini")

# --- Data Models ---

class TestCaseGenerationRequest(BaseModel):
    """Request model for generating a single test case"""
    acceptance_criteria: str = Field(default=None, description="The acceptance criteria in natural language")
    project_context: Dict = Field(default={}, description="Project, module and suite context")
    tags: Optional[str] = Field(default=None, description="Optional tags for the test case")
    bdd: Dict = Field(default=None, description="Structured BDD object for code generation")
    language: str = Field(default="javascript", description="Target language for code export")


class TestStructureGenerationRequest(BaseModel):
    """Request model for generating module + test suite + test cases structure"""
    scenario_description: str = Field(..., description="Brief test scenario description")
    project_id: str = Field(..., description="ID of the project")
    project_name: Optional[str] = None


class FeedbackRequest(BaseModel):
    """Model for collecting feedback on generated tests"""
    original_input: str
    generated_output: Dict
    rating: int = Field(..., ge=1, le=5)
    comments: Optional[str] = None
    corrections: Optional[Dict] = None

class AIOutputValidationError(Exception):
    """Raised when AI output is not usable"""
    pass

class InsufficientContentError(Exception):
    """Raised when AI output lacks required content"""
    pass


class MultipleTestData(BaseModel):
    """Model for multiple test data variants with flexible fields"""
    title: str = Field(..., description="Title/name for this test variant")
    
    class Config:
        extra = "allow"

    def __getitem__(self, key):
        """Allow dict-like access to extra fields"""
        return getattr(self, key, None)
    
    def get(self, key, default=None):
        """Allow dict-like get method"""
        return getattr(self, key, default)

class PlaywrightGenerationRequest(BaseModel):
    """Request model for generating Playwright test code using LLM"""
    test_name: str = Field(..., description="Name for the generated test")
    test_steps: List[Dict] = Field(..., description="List of test steps with actions and selectors")
    multipleTest: List[MultipleTestData] = Field(..., description="List of test data variants")
    language: str = Field(default="javascript", description="Target language (javascript/python/java/csharp)")
    page_url: Optional[str] = Field(default=None, description="Base URL for the test")
    additional_context: Optional[str] = Field(default=None, description="Additional context or requirements")

# --- Core Logic for Test Case Generation ---
def validate_bdd_output(structured_bdd: Dict) -> None:
    """
    Validate that the BDD output contains usable scenarios
    """
    if not structured_bdd.get("scenarios"):
        raise InsufficientContentError("No test scenarios were generated")
    
    valid_scenarios = []
    for scenario in structured_bdd["scenarios"]:
        if (scenario.get("name") and 
            (scenario.get("given") or scenario.get("when") or scenario.get("then"))):
            valid_scenarios.append(scenario)
    
    if not valid_scenarios:
        raise InsufficientContentError("Generated scenarios lack proper Given-When-Then structure")
    
    structured_bdd["scenarios"] = valid_scenarios


def generate_test_case_prompt(acceptance_criteria: str, project_context: Dict, tags: Optional[str] = None) -> str:
    """
    Create an optimized prompt for the LLM to generate BDD test cases
    """
    context_str = f"Project: {project_context.get('project_name', 'Unknown')}"
    if 'module_name' in project_context:
        context_str += f"\nModule: {project_context['module_name']}"
    if 'suite_name' in project_context:
        context_str += f"\nTest Suite: {project_context['suite_name']}"
    
    tags_str = tags if tags else "None"
    
    prompt = f"""
    You are a senior QA automation engineer embedded in a cross-functional Agile team. Your task is to convert business requirements—provided as user stories, acceptance criteria, or product descriptions—into structured BDD-style test scenarios.
    
    These scenarios must be:

        1. Business-relevant (aligned with stakeholder intent),
        2. Automation-ready (suitable for UI, API, or service-layer testing),
        3. Implementation-agnostic (not tightly coupled to HTML, CSS, or code details),
        4. Written in consistent, reusable Gherkin syntax
    
    Your Output Must Include:

        1) A Feature title and a short feature description that captures the business value.
        2) A set of Scenarios, each with a descriptive scenario name, covering:
            - Positive flows (expected behaviour, happy paths)
            - Negative flows (invalid input, validation errors, failed conditions, edge errors)
            - Edge cases (limits, boundaries, atypical inputs)
            - (Optional but encouraged): Scenarios for security, performance, or accessibility concerns when relevant.
        3) Additionally, only include scenarios for:
            i. Security — if the input includes security-relevant terms
            (e.g., authentication, roles, access control, injection, encryption)
            ii. Performance — if the input includes performance-related cues
            (e.g., load, concurrency, response time, scalability)
            iii. Accessibility — if the input references accessibility concerns
            (e.g., keyboard navigation, screen readers, alt text, WCAG compliance).

    Critical Behaviour Guideline:
        Do not reuse canned or generic examples.
        When security, performance, or accessibility cues are detected in the input, your generated scenario must be:
            1) "Directly relevant to the specific concern mentioned"
            2) "Adapted to the domain and context of the input"
            3) "Focused on observable behaviour or risk being mitigated, not implementation"

    Style Guidelines:
        1) Use proper Gherkin syntax: Given, When, Then, with And / But where appropriate.
        2) You may reference UI/API interactions (e.g., "submit the form", "call the endpoint"), but avoid low-level details like selectors, payload structures, or backend implementations.
        3) Focus on observable outcomes and user-perceivable effects.
        4) Avoid overly technical or implementation-bound phrasing.
        5) Write steps that are: 
            - Concise
            - Clear
            - Reusable across tests
    Input:
    {acceptance_criteria}

    Context (Optional):
    {context_str}

    Tags (Optional):
    {tags_str}

    
    Output Format:
        Feature: [Feature Title]
        [One or two-line description capturing the business goal or system behaviour.]

        Scenario: [Positive Flow Title]
            Given ...
            When ...
            Then ...

        Scenario: [Negative Flow Title]
            Given ...
            When ...
            Then ...

        Scenario: [Edge Case Title]
            Given ...
            When ...
            Then ...

        # Only include the following IF relevant terms appear in the input:

        Scenario: [Security - Example: Unauthorised Access]
            Given I am not logged in
            When I attempt to access the admin dashboard
            Then I should be redirected to the login page

        Scenario: [Performance - Example: High Load Handling]
            Given 100 users are simultaneously submitting the form
            When all submissions are processed
            Then the system should respond to each request within 2 seconds

        Scenario: [Accessibility - Example: Keyboard Navigation]
            Given I navigate to the form using only a keyboard
            When I tab through the inputs
            Then I should be able to reach and submit the form without using a mouse
    """
    return prompt

def create_playwright_prompt(test_name: str, test_steps: List[Dict], multiple_test: List[Dict], language: str, page_url: str = None, additional_context: str = None) -> str:
    """Create a detailed prompt for LLM to generate Playwright code"""
    
    prompt = f"""You are an expert test automation engineer. Generate a complete Playwright test in {language} based on the following requirements:

Test Name: {test_name}
Target Language: {language}
{"Base URL: " + page_url if page_url else ""}

Test Steps:
"""
    
    for i, step in enumerate(test_steps, 1):
        action = step.get('action', '')
        selector = step.get('selector', '')
        text = step.get('text', '')
        
        prompt += f"{i}. Action: {action}\n"
        prompt += f"   Selector: {selector}\n"
        if text:
            prompt += f"   Text/Value: {text}\n"
        prompt += "\n"
    
    prompt += "Test Data Variants:\n"
    for i, test_data in enumerate(multiple_test, 1):
        prompt += f"{i}. {test_data.get('title', f'Test {i}')}\n"
        
        for key, value in test_data.items():
            if key != 'title':
                prompt += f"   {key}: {value}\n"
        prompt += "\n"
    
    if additional_context:
        prompt += f"Additional Context: {additional_context}\n\n"
    
    if language.lower() == "javascript":
        prompt += """
Requirements:
- Use @playwright/test framework
- Generate separate test cases for each test data variant
- Use test.describe() to group related tests
- Replace template values (e.g., email/password) with actual values from test data
- Include proper async/await syntax
- Add meaningful assertions and waits where appropriate
- You must not add comments in the code
- Use modern JavaScript best practices
- Use expect() for assertions

Generate ONLY the test code without explanations or markdown formatting.
"""
    elif language.lower() == "java":
        prompt += """
Requirements:
- Use @playwright/test framework
- Generate separate test cases for each test data variant
- Use test.describe() to group related tests
- Replace template values (e.g., email/password) with actual values from test data
- Include proper async/await syntax
- Add meaningful assertions and waits where appropriate
- You must not add comments in the code
- Use modern Java best practices
- normal Java class with main() method, just pure Playwright code that can be run directly.
- Use expect() for assertions

Generate ONLY the test code without explanations or markdown formatting.
"""
    elif language.lower() == "csharp" or language.lower() == "c#":
        prompt += """
Requirements:
- Use Microsoft.Playwright with NUnit framework
- Generate a complete test class with namespace PlaywrightTests
- Class name should be based on the test name (e.g., {TestName}Tests)
- Include the following required imports:
  * using System;
  * using System.IO;
  * using System.Threading.Tasks;
  * using Microsoft.Playwright;
  * using NUnit.Framework;
  * using AventStack.ExtentReports;

CRITICAL TEST STRUCTURE - Follow this exact pattern:
1. Class should be decorated with [TestFixture]
2. Include private fields:
   - private IBrowser _browser;
   - private IBrowserContext _context;
   - private IPage _page;
   - private static ExtentReports _extent;
   - private ExtentTest _test;

3. [OneTimeSetUp] method:
   - Initialize ExtentReports: _extent = ExtentManager.GetExtent();

4. [SetUp] method - Must include:
   - Create test instance: _test = _extent.CreateTest(TestContext.CurrentContext.Test.Name);
   - Create Reports directory: var reportDir = Path.Combine(Directory.GetCurrentDirectory(), "Reports");
   - Get test name: var testName = TestContext.CurrentContext.Test.Name;
   - Define video path: var videoFilePath = Path.Combine(reportDir, $"{testName}.webm");
   - Delete old video if exists: if (File.Exists(videoFilePath)) File.Delete(videoFilePath);
   - Launch browser with Chromium (Headless = true)
   - Create context with video recording:
     * RecordVideoDir = reportDir
     * RecordVideoSize = new RecordVideoSize { Width = 1280, Height = 720 }
   - Create page from context

5. [TearDown] method - Must include:
   - Get test status: var testStatus = TestContext.CurrentContext.Result.Outcome.Status;
   - Get test name: var testName = TestContext.CurrentContext.Test.Name;
   - Define paths for screenshot and video (use testName for video)
   - Capture screenshot: await _page.ScreenshotAsync(new PageScreenshotOptions { Path = screenshotPath });
   - Add screenshot to report based on test status (Pass/Fail)
   - Close resources in correct order:
     * await _page.CloseAsync();
     * await _context.CloseAsync();
     * await _browser.CloseAsync();
   - Handle video file:
     * Find latest .webm file in Reports directory
     * Move to final video path with test name (e.g., {testName}.webm)
     * Embed video in ExtentReports using HTML video tag
   - Flush reports: _extent.Flush();

6. Test Methods:
   - Generate separate [Test] methods for each test data variant
   - Each test should be async Task
   - Replace template values (e.g., email/password) with actual values from test data
   - Include proper await syntax for all Playwright operations
   - Add meaningful assertions using NUnit Assert or Playwright expect()
   - Use proper exception handling in try-catch blocks where appropriate

IMPORTANT:
- You must not add comments in the code
- Follow the exact structure from the reference implementation
- Ensure video recording is test-level (one video per test method using test name)
- Screenshots should be test-level (one per test method)
- All async operations must use await
- Use modern C# best practices
- Proper resource disposal order is critical for video recording

Generate ONLY the complete test class code without explanations or markdown formatting.
"""
    else:  # Python
        prompt += """
Requirements:
- Use pytest with playwright.sync_api
- Generate separate test functions for each test data variant
- Include proper imports (pytest, Page, expect)
- Replace template values (e.g., email/password) with actual values from test data
- Add meaningful assertions and waits where appropriate
- Use Python best practices.
- You must not add docstrings and comments in the code.
- Use expect() for assertions.
- Follow PEP 8 style guidelines.

Generate ONLY the test code without explanations or markdown formatting.
"""
    
    return prompt

def parse_bdd_response(raw_response: str) -> Dict:
    """
    Process the AI-generated response into structured BDD format
    """
    lines = raw_response.strip().split("\n")
    
    feature = ""
    scenarios = []
    current_scenario = None
    current_step_type = None
    
    for line in lines:
        line = line.strip()
        if not line:
            continue
            
        if line.lower().startswith("feature:"):
            feature = line[8:].strip()
        elif line.lower().startswith("scenario:"):
            if current_scenario:
                scenarios.append(current_scenario)
            current_scenario = {
                "name": line[9:].strip(),
                "given": [],
                "when": [],
                "then": []
            }
        elif line.lower().startswith("given "):
            current_step_type = "given"
            current_scenario["given"].append(line[6:].strip())
        elif line.lower().startswith("when "):
            current_step_type = "when"
            current_scenario["when"].append(line[5:].strip())
        elif line.lower().startswith("then "):
            current_step_type = "then"
            current_scenario["then"].append(line[5:].strip())
        elif line.lower().startswith("and ") and current_step_type:
            step_text = line[4:].strip()
            current_scenario[current_step_type].append(f"And {step_text}")
        elif line.lower().startswith("but ") and current_step_type:
            step_text = line[4:].strip()
            current_scenario[current_step_type].append(f"But {step_text}")
    
    if current_scenario:
        scenarios.append(current_scenario)
    
    return {
        "feature": feature,
        "scenarios": scenarios
    }

def generate_test_code(structured_bdd: Dict, language: str = "c#") -> str:
    """
    Convert structured BDD into executable test code
    """
    if language == "c#" or language == "C#":
        return generate_nunit_bdd_code(structured_bdd)
    elif language == "python" or language == "Python":
        return generate_pytest_bdd_code(structured_bdd)
    elif language == "java" or language == "Java":
        return generate_cucumber_java_code(structured_bdd)
    elif language == "javascript" or language == "JavaScript":
        return generate_cucumber_js_code(structured_bdd)
    else:
        raise ValueError(f"Unsupported language: {language}")


def generate_pytest_bdd_code(bdd: Dict) -> str:
    """Generate pytest-bdd compatible Python code"""
    feature_name = bdd["feature"]
    scenarios = bdd["scenarios"]
    
    code = f"""
from pytest_bdd import scenario, given, when, then, parsers
from pytest import fixture

# Feature: {feature_name}
"""

    processed_steps = set()
    
    for i, scenario in enumerate(scenarios):
        scenario_name = scenario["name"]
        function_name = scenario_name.lower().replace(" ", "_").replace("-", "_")
        
        code += f"""
@scenario('test_{function_name}.feature', '{scenario_name}')
def test_{function_name}():
    \"\"\"Test for: {scenario_name}\"\"\"
    pass

"""
        for given_step in scenario["given"]:
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                code += f"""
@given(parsers.parse('{clean_step}'))
def given_{method_name}(context):
    # TODO: Implement Given step
    pass
"""
                processed_steps.add(clean_step)

        for when_step in scenario["when"]:
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                code += f"""
@when(parsers.parse('{clean_step}'))
def when_{method_name}(context):
    # TODO: Implement When step
    pass
"""
                processed_steps.add(clean_step)

        for then_step in scenario["then"]:
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                code += f"""
@then(parsers.parse('{clean_step}'))
def then_{method_name}(context):
    # TODO: Implement Then step
    pass
"""
                processed_steps.add(clean_step)
    
    return code


def generate_cucumber_java_code(bdd: Dict) -> str:
    """Generate Cucumber Java code"""
    feature_name = bdd["feature"]
    scenarios = bdd["scenarios"]
    
    class_name = ''.join(word.capitalize() for word in feature_name.split())
    if not class_name.endswith("StepDefs"):
        class_name += "StepDefs"
    
    code = f"""package stepDefinitions;

import io.cucumber.java.en.Given;
import io.cucumber.java.en.When;
import io.cucumber.java.en.Then;
import org.junit.Assert;

public class {class_name} {{

"""
    
    processed_steps = set()
    
    for scenario in scenarios:
        for given_step in scenario["given"]:
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:30].lower().replace(" ", "_").replace("'", "").replace("\"", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                step_text = clean_step.replace("\"", "\\\"").replace("\\", "\\\\")
                
                code += f"""    @Given("{step_text}")
    public void given_{method_name}() {{
        // TODO: Implement Given step
        throw new io.cucumber.java.PendingException();
    }}

"""
                processed_steps.add(clean_step)

        for when_step in scenario["when"]:
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:30].lower().replace(" ", "_").replace("'", "").replace("\"", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                step_text = clean_step.replace("\"", "\\\"").replace("\\", "\\\\")
                
                code += f"""    @When("{step_text}")
    public void when_{method_name}() {{
        // TODO: Implement When step
        throw new io.cucumber.java.PendingException();
    }}

"""
                processed_steps.add(clean_step)

        for then_step in scenario["then"]:
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:30].lower().replace(" ", "_").replace("'", "").replace("\"", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                step_text = clean_step.replace("\"", "\\\"").replace("\\", "\\\\")
                
                code += f"""    @Then("{step_text}")
    public void then_{method_name}() {{
        // TODO: Implement Then step
        Assert.fail("Step not yet implemented");
    }}

"""
                processed_steps.add(clean_step)
    
    code += "}"
    
    return code


def generate_cucumber_js_code(bdd: Dict) -> str:
    """Generate Cucumber JavaScript code"""
    feature_name = bdd["feature"]
    scenarios = bdd["scenarios"]
    
    code = f"""const {{ Given, When, Then }} = require('@cucumber/cucumber');
const {{ expect }} = require('chai');

// Feature: {feature_name}

"""
    
    processed_steps = set()
    
    for scenario in scenarios:
        for given_step in scenario["given"]:
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                step_text = clean_step.replace("'", "\\'").replace("\"", "\\\"")
                
                code += f"""Given('{step_text}', function () {{
    // TODO: Implement Given step
    return 'pending';
}});

"""
                processed_steps.add(clean_step)

        for when_step in scenario["when"]:
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                step_text = clean_step.replace("'", "\\'").replace("\"", "\\\"")
                
                code += f"""When('{step_text}', function () {{
    // TODO: Implement When step
    return 'pending';
}});

"""
                processed_steps.add(clean_step)

        for then_step in scenario["then"]:
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                step_text = clean_step.replace("'", "\\'").replace("\"", "\\\"")
                
                code += f"""Then('{step_text}', function () {{
    // TODO: Implement Then step
    throw new Error('Step not yet implemented');
}});

"""
                processed_steps.add(clean_step)
    
    return code

def generate_nunit_bdd_code(bdd: Dict) -> str:
    """Generate NUnit and SpecFlow compatible C# code"""
    feature_name = bdd["feature"]
    scenarios = bdd["scenarios"]
    
    class_name = ''.join(word.capitalize() for word in feature_name.split())
    if not class_name.endswith("Steps"):
        class_name += "Steps"
    
    code = f"""using NUnit.Framework;
using TechTalk.SpecFlow;
using System;
using System.Threading.Tasks;

namespace TestAutomation.StepDefinitions
{{
    [Binding]
    public class {class_name}
    {{
        private readonly ScenarioContext _scenarioContext;

        public {class_name}(ScenarioContext scenarioContext)
        {{
            _scenarioContext = scenarioContext;
        }}

"""
    
    processed_steps = set()
    
    for i, scenario in enumerate(scenarios):
        scenario_name = scenario["name"]
        function_name = ''.join(word.capitalize() for word in scenario_name.split())
        function_name = ''.join(c for c in function_name if c.isalnum())
        
        code += f"""        [Test]
        [Scenario("{scenario_name}")]
        public void Test_{function_name}()
        {{
            // This method ties the test to the corresponding scenario in the feature file
            // Steps are implemented separately below
        }}

"""
        
        for given_step in scenario["given"]:
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                step_text = clean_step.replace("\"", "\\\"")
                
                code += f"""        [Given(@"{step_text}")]
        public void Given_{method_name}()
        {{
            // TODO: Implement Given step
            throw new PendingStepException();
        }}

"""
                processed_steps.add(clean_step)

        for when_step in scenario["when"]:
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                step_text = clean_step.replace("\"", "\\\"")
                
                code += f"""        [When(@"{step_text}")]
        public void When_{method_name}()
        {{
            // TODO: Implement When step
            throw new PendingStepException();
        }}

"""
                processed_steps.add(clean_step)

        for then_step in scenario["then"]:
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                step_text = clean_step.replace("\"", "\\\"")
                
                code += f"""        [Then(@"{step_text}")]
        public void Then_{method_name}()
        {{
            // TODO: Implement Then step
            Assert.fail("Step not yet implemented");
        }}

"""
                processed_steps.add(clean_step)
    
    code += """    }
}"""
    
    return code

# --- API Endpoints ---

@app.post("/api/test-cases/generate")
async def generate_test_case(request: TestCaseGenerationRequest):
    """
    API endpoint for generating test cases from acceptance criteria
    """
    try:

        if request.bdd is not None:
            try:
                if not request.bdd.get("scenarios"):
                    raise HTTPException(
                        status_code=400, 
                        detail="Invalid BDD structure: missing scenarios"
                    )
                
                code = generate_test_code(request.bdd, request.language)
                
                return {
                    "code": code,
                    "language": request.language,
                    "feature": request.bdd.get("feature", ""),
                    "scenario_count": len(request.bdd.get("scenarios", []))
                }
                
            except ValueError as e:
                raise HTTPException(status_code=400, detail=str(e))
            except Exception as e:
                logger.error(f"Error generating code from BDD: {str(e)}")
                raise HTTPException(status_code=500, detail=f"Error generating code from BDD: {str(e)}")

        acceptance_criteria = request.acceptance_criteria.strip() if request.acceptance_criteria else None
        if not acceptance_criteria:
            acceptance_criteria = None
        
        prompt = generate_test_case_prompt(acceptance_criteria, request.project_context, request.tags)
        
        try:
            response = client.chat.completions.create(
                model=LLM_MODEL,
                messages=[
                    {"role": "system", "content": "You are a senior QA automation engineer embedded in a cross-functional Agile team. Your task is to convert business requirements—provided as user stories, acceptance criteria, or product descriptions—into structured BDD-style test scenarios."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.5,
                max_tokens=2000
            )
        except Exception as ai_error:
            logger.error(f"AI API Error: {str(ai_error)}")
            raise HTTPException(
                status_code=503, 
                detail="Something went wrong while contacting the AI engine. Please try again in a few moments."
            )
        
        raw_response = response.choices[0].message.content
        
        structured_bdd = parse_bdd_response(raw_response)

        try:
            validate_bdd_output(structured_bdd)
        except InsufficientContentError as e:
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "We couldn't generate usable test scenarios from the provided description. Please try refining your input or add more context.",
                    "error_type": "insufficient_content",
                    "can_retry": True,
                    "original_input": request.acceptance_criteria
                }
            )

        code = generate_test_code(structured_bdd, request.language)
        
        bdd_preview = format_bdd_for_preview(structured_bdd)
        
        return {
            "bdd": structured_bdd,
            "preview": bdd_preview,
            "code": code,
            "raw_response": raw_response
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating test case: {str(e)}")
        if "no scenarios" in str(e).lower() or "empty" in str(e).lower():
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "We couldn't generate test scenarios from the provided description. Please try refining your input or add more context.",
                    "error_type": "insufficient_content", 
                    "can_retry": True,
                    "original_input": request.acceptance_criteria
                }
            )
        raise HTTPException(status_code=500, detail=f"Error generating test case: {str(e)}")


def format_bdd_for_preview(bdd: Dict) -> str:
    """Format BDD structure for preview display"""
    feature = bdd["feature"]
    scenarios = bdd["scenarios"]
    
    preview = f"Feature: {feature}\n\n"
    
    for scenario in scenarios:
        preview += f"  Scenario: {scenario['name']}\n"
        
        for i, given in enumerate(scenario["given"]):
            if i == 0:
                if given.lower().startswith("given "):
                    preview += f"    {given}\n"
                else:
                    preview += f"    Given {given}\n"
            else:
                if given.lower().startswith(("and ", "but ")):
                    preview += f"    {given}\n"
                else:
                    preview += f"    And {given}\n"
        
        for i, when in enumerate(scenario["when"]):
            if i == 0:
                if when.lower().startswith("when "):
                    preview += f"    {when}\n"
                else:
                    preview += f"    When {when}\n"
            else:
                if when.lower().startswith(("and ", "but ")):
                    preview += f"    {when}\n"
                else:
                    preview += f"    And {when}\n"
        
        for i, then in enumerate(scenario["then"]):
            if i == 0:
                if then.lower().startswith("then "):
                    preview += f"    {then}\n"
                else:
                    preview += f"    Then {then}\n"
            else:
                if then.lower().startswith(("and ", "but ")):
                    preview += f"    {then}\n"
                else:
                    if any(neg_word in then.lower() for neg_word in ['not', 'should not', 'cannot', 'unable', 'fail', 'error', 'invalid']):
                        preview += f"    But {then}\n"
                    else:
                        preview += f"    And {then}\n"
            
        preview += "\n"
        
    return preview


@app.post("/api/playwright/generate-llm")
async def generate_playwright_test_with_llm(request: PlaywrightGenerationRequest):
    """
    API endpoint for generating Playwright test code using LLM
    """
    try:
        if not request.test_steps:
            raise HTTPException(
                status_code=400, 
                detail="No test steps provided"
            )
        
        if request.language.lower() not in ["javascript", "python", "java", "csharp", "c#"]:
            raise HTTPException(
                status_code=400,
                detail="Language must be 'javascript', 'python', 'java', or 'csharp'"
            )
        
        multiple_test_dict = []
        for test in request.multipleTest:
            test_dict = test.model_dump()
            multiple_test_dict.append(test_dict)
            
        prompt = create_playwright_prompt(
            test_name=request.test_name,
            test_steps=request.test_steps,
            multiple_test=multiple_test_dict,
            language=request.language,
            page_url=request.page_url,
            additional_context=request.additional_context
        )
        
        logger.info(f"Generating {request.language} code for test: {request.test_name} with {len(request.multipleTest)} variants")
        print("\n================================\n",request.language," Prompt:\n", prompt)

        try:
            response = client.chat.completions.create(
                model="gpt-4.1",
                messages=[
                    {
                        "role": "system", 
                        "content": "You are an expert test automation engineer specializing in Playwright. Generate clean, production-ready test code."
                    },
                    {
                        "role": "user", 
                        "content": prompt
                    }
                ],
                max_tokens=3000,
                temperature=0.1,
                top_p=0.9
            )
        
            generated_code = response.choices[0].message.content.strip()
        
        except Exception as e:
            logger.error(f"Error calling OpenAI API: {str(e)}")
            raise HTTPException(status_code=500, detail=f"LLM generation failed: {str(e)}")
        
        if not generated_code:
            raise HTTPException(
                status_code=500,
                detail="LLM returned empty code"
            )
        
        return {
            "code": generated_code,
            "language": request.language,
            "test_name": request.test_name,
            "step_count": len(request.test_steps),
            "variant_count": len(request.multipleTest)
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating Playwright code with LLM: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error generating Playwright code: {str(e)}"
        )


@app.post("/api/refine-acceptance-criteria")
async def refine_acceptance_criteria(request: dict):
    """
    Refines vague or incomplete acceptance criteria using an LLM.
    """
    try:
        user_input = request.get("input", "").strip()
        
        if not user_input:
            return {"refined": "Please provide some initial acceptance criteria or a brief description of the feature."}
        
        refinement_prompt = f"""
        The user provided the following vague or incomplete acceptance criteria: "{user_input}"

        Rewrite this into a clear and complete acceptance criterion suitable for generating test cases.
        Be specific about:
        - The user action or system behavior
        - Expected outcomes
        - Preconditions if needed

        Example Input: "test login"
        Example Output: "Users should be able to log in with a valid email and password and should be redirected to the dashboard on successful login."

        Return only the rewritten acceptance criteria as a plain string.
        """

        response = client.chat.completions.create(
            model=LLM_MODEL,
            messages=[
                {"role": "system", "content": "You are a test analyst helping to rewrite vague acceptance criteria into clear, testable statements."},
                {"role": "user", "content": refinement_prompt}
            ],
            temperature=0.4,
            max_tokens=200
        )

        refined_text = response.choices[0].message.content.strip().strip('"')
        return {"refined": refined_text}
    
    except Exception as e:
        logger.error(f"Error refining acceptance criteria: {str(e)}")
        return {"refined": "Unable to process input. Please try again later or provide a more descriptive statement."}


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(app, host=os.getenv("UVICORN_HOST"), port=int(os.getenv("UVICORN_PORT")))