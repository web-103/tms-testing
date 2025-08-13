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
# from groq import Groq
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware

# CORS
# origins = [
#     "http://localhost",
#     "http://localhost:3000",
#     "http://localhost:8000",
#     "http://localhost:8001"
# ]



load_dotenv()

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize FastAPI app
app = FastAPI(title="QA Test Automation AI Service")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
# Configure OpenAI API (or other LLM provider)
# openai.api_key = os.getenv("OPENAI_API_KEY")
client = OpenAI(api_key = os.getenv("OPENAI_API_KEY"))
# client = Groq(api_key = os.getenv("GROQ_API_KEY"))
LLM_MODEL = os.getenv("LLM_MODEL", "gpt-4o-mini")
# LLM_MODEL = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")

# --- Data Models ---

class TestCaseGenerationRequest(BaseModel):
    """Request model for generating a single test case"""
    acceptance_criteria: str = Field(default=None, description="The acceptance criteria in natural language")
    project_context: Dict = Field(default={}, description="Project, module and suite context")
    # tags: Optional[List[str]] = Field(default=None, description="Optional tags for the test case")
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
        extra = "allow"  # Allow additional fields beyond the defined ones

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
    multipleTest: Optional[List[MultipleTestData]] = Field(default=None, description="List of test data variants (optional)")
    language: str = Field(default="javascript", description="Target language (javascript/python)")
    page_url: Optional[str] = Field(default=None, description="Base URL for the test")
    additional_context: Optional[str] = Field(default=None, description="Additional context or requirements")
# --- Core Logic for Test Case Generation ---
def validate_bdd_output(structured_bdd: Dict) -> None:
    """
    Validate that the BDD output contains usable scenarios
    """
    if not structured_bdd.get("scenarios"):
        raise InsufficientContentError("No test scenarios were generated")
    
    # Check if scenarios have meaningful content
    valid_scenarios = []
    for scenario in structured_bdd["scenarios"]:
        if (scenario.get("name") and 
            (scenario.get("given") or scenario.get("when") or scenario.get("then"))):
            valid_scenarios.append(scenario)
    
    if not valid_scenarios:
        raise InsufficientContentError("Generated scenarios lack proper Given-When-Then structure")
    
    # Update the structured_bdd with only valid scenarios
    structured_bdd["scenarios"] = valid_scenarios

def validate_structure_content(structure: Dict) -> None:
    """
    Validate that the structure contains meaningful test content
    """
    # Check if module has meaningful name
    module_name = structure.get("module", {}).get("name", "").strip()
    if not module_name or module_name.lower() in ["unknown", "default", "module", "extracted module"]:
        raise InsufficientContentError("Generated module name is not meaningful")
    
    # Check if test suites exist and have content
    test_suites = structure.get("test_suites", [])
    if not test_suites:
        raise InsufficientContentError("No test suites were generated")
    
    # Validate test suites have meaningful content
    valid_suites = []
    for suite in test_suites:
        suite_name = suite.get("name", "").strip()
        test_cases = suite.get("test_cases", [])
        
        if (suite_name and 
            suite_name.lower() not in ["default", "suite", "default suite"] and
            test_cases):
            # Check if test cases have meaningful names
            valid_cases = [
                case for case in test_cases 
                if case.get("name", "").strip() and 
                case.get("name", "").lower() not in ["default", "test", "default test case"]
            ]
            if valid_cases:
                suite["test_cases"] = valid_cases
                valid_suites.append(suite)
    
    if not valid_suites:
        raise InsufficientContentError("Generated test suites lack meaningful content")
    
    structure["test_suites"] = valid_suites

def generate_improvement_suggestions(original_input: str, error_type: str) -> List[str]:
    """
    Generate suggestions to help users improve their input
    """
    suggestions = []
    
    if error_type == "insufficient_content":
        suggestions.extend([
            "Try adding more specific details about the functionality you want to test",
            "Include user actions and expected outcomes in your description",
            "Mention the type of application or system being tested"
        ])
    
    if len(original_input.strip()) < 50:
        suggestions.append("Your description seems quite brief - try adding more context and details")
    
    if not any(word in original_input.lower() for word in ["user", "should", "when", "then", "verify", "check", "test"]):
        suggestions.append("Include user actions and verification points (what should happen when users perform certain actions)")
    
    if not suggestions:
        suggestions = [
            "Try rephrasing your description with more specific details",
            "Break down the functionality into smaller, testable components",
            "Include both positive and negative test scenarios"
        ]
    
    return suggestions


def generate_test_case_prompt(acceptance_criteria: str, project_context: Dict, tags: Optional[str] = None) -> str:
    """
    Create an optimized prompt for the LLM to generate BDD test cases
    """
    # Format project context for clarity
    context_str = f"Project: {project_context.get('project_name', 'Unknown')}"
    if 'module_name' in project_context:
        context_str += f"\nModule: {project_context['module_name']}"
    if 'suite_name' in project_context:
        context_str += f"\nTest Suite: {project_context['suite_name']}"
    
    # Format tags
    # tags_str = ", ".join(tags) if tags else "None"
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
            1) “Directly relevant to the specific concern mentioned”
            2) “Adapted to the domain and context of the input”
            3) “Focused on observable behaviour or risk being mitigated, not implementation”

    Style Guidelines:
        1) Use proper Gherkin syntax: Given, When, Then, with And / But where appropriate.
        2) You may reference UI/API interactions (e.g., “submit the form”, “call the endpoint”), but avoid low-level details like selectors, payload structures, or backend implementations.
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

def create_playwright_prompt(test_name: str, test_steps: List[Dict], multiple_test: Optional[List[Dict]], language: str, page_url: str = None, additional_context: str = None) -> str:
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
    
    # Only add test data variants if they exist
    if multiple_test and len(multiple_test) > 0:
        prompt += "Test Data Variants:\n"
        for i, test_data in enumerate(multiple_test, 1):
            prompt += f"{i}. {test_data.get('title', f'Test {i}')}\n"
            
            # Dynamically add all fields except 'title'
            for key, value in test_data.items():
                if key != 'title':
                    prompt += f"   {key}: {value}\n"
            prompt += "\n"
    else:
        prompt += "Generate a single test case with the provided steps.\n\n"
    
    if additional_context:
        prompt += f"Additional Context: {additional_context}\n\n"
    
    if language.lower() == "javascript":
        if multiple_test and len(multiple_test) > 0:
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
        else:
            prompt += """
Requirements:
- Use @playwright/test framework
- Generate a single test case with the provided steps
- Include proper async/await syntax
- Add meaningful assertions and waits where appropriate
- You must not add comments in the code
- Use modern JavaScript best practices
- Use expect() for assertions

Generate ONLY the test code without explanations or markdown formatting.
"""
    else:  # Python
        if multiple_test and len(multiple_test) > 0:
            prompt += """
Requirements:
- Use pytest with playwright.sync_api
- Generate separate test functions for each test data variant
- Include proper imports (pytest, Page, expect)
- Replace template values (e.g., email/password) with actual values from test data
- Add meaningful assertions and waits where appropriate
- Use Python best practices
- You must not add docstrings and comments in the code
- Use expect() for assertions
- Follow PEP 8 style guidelines

Generate ONLY the test code without explanations or markdown formatting.
"""
        else:
            prompt += """
Requirements:
- Use pytest with playwright.sync_api
- Generate a single test function with the provided steps
- Include proper imports (pytest, Page, expect)
- Add meaningful assertions and waits where appropriate
- Use Python best practices
- You must not add docstrings and comments in the code
- Use expect() for assertions
- Follow PEP 8 style guidelines

Generate ONLY the test code without explanations or markdown formatting.
"""
    
    return prompt
def parse_bdd_response(raw_response: str) -> Dict:
    """
    Process the AI-generated response into structured BDD format
    """
    # Basic parsing of Gherkin syntax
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
            # Store as "And" step with the actual step text
            step_text = line[4:].strip()
            current_scenario[current_step_type].append(f"And {step_text}")
        elif line.lower().startswith("but ") and current_step_type:
            # Store as "But" step with the actual step text
            step_text = line[4:].strip()
            current_scenario[current_step_type].append(f"But {step_text}")
    
    # Add the last scenario if exists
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

    processed_steps = set()  # To avoid duplicate step definitions
    
    for i, scenario in enumerate(scenarios):
        scenario_name = scenario["name"]
        # Convert spaces to underscores for function name
        function_name = scenario_name.lower().replace(" ", "_").replace("-", "_")
        
        code += f"""
@scenario('test_{function_name}.feature', '{scenario_name}')
def test_{function_name}():
    \"\"\"Test for: {scenario_name}\"\"\"
    pass

"""
        # Add step definitions
        for given_step in scenario["given"]:
            # Remove "And " or "But " prefix for step definition matching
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
            # Remove "And " or "But " prefix for step definition matching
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
            # Remove "And " or "But " prefix for step definition matching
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
    
    # Create a class name from the feature name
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
    
    # Process each scenario to generate step definitions
    processed_steps = set()  # To avoid duplicate step definitions
    
    for scenario in scenarios:
        # Add Given steps
        for given_step in scenario["given"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                # Create a valid Java method name for the step
                method_name = clean_step[:30].lower().replace(" ", "_").replace("'", "").replace("\"", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                # Escape quotes and special characters in the step text
                step_text = clean_step.replace("\"", "\\\"").replace("\\", "\\\\")
                
                code += f"""    @Given("{step_text}")
    public void given_{method_name}() {{
        // TODO: Implement Given step
        throw new io.cucumber.java.PendingException();
    }}

"""
                processed_steps.add(clean_step)

        # Add When steps
        for when_step in scenario["when"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                # Create a valid Java method name for the step
                method_name = clean_step[:30].lower().replace(" ", "_").replace("'", "").replace("\"", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                # Escape quotes and special characters in the step text
                step_text = clean_step.replace("\"", "\\\"").replace("\\", "\\\\")
                
                code += f"""    @When("{step_text}")
    public void when_{method_name}() {{
        // TODO: Implement When step
        throw new io.cucumber.java.PendingException();
    }}

"""
                processed_steps.add(clean_step)

        # Add Then steps
        for then_step in scenario["then"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                # Create a valid Java method name for the step
                method_name = clean_step[:30].lower().replace(" ", "_").replace("'", "").replace("\"", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                # Escape quotes and special characters in the step text
                step_text = clean_step.replace("\"", "\\\"").replace("\\", "\\\\")
                
                code += f"""    @Then("{step_text}")
    public void then_{method_name}() {{
        // TODO: Implement Then step
        Assert.fail("Step not yet implemented");
    }}

"""
                processed_steps.add(clean_step)
    
    # Close class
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
    
    # Process each scenario to generate step definitions
    processed_steps = set()  # To avoid duplicate step definitions
    
    for scenario in scenarios:
        # Add Given steps
        for given_step in scenario["given"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                # Escape quotes and special characters in the step text
                step_text = clean_step.replace("'", "\\'").replace("\"", "\\\"")
                
                code += f"""Given('{step_text}', function () {{
    // TODO: Implement Given step
    return 'pending';
}});

"""
                processed_steps.add(clean_step)

        # Add When steps
        for when_step in scenario["when"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                # Escape quotes and special characters in the step text
                step_text = clean_step.replace("'", "\\'").replace("\"", "\\\"")
                
                code += f"""When('{step_text}', function () {{
    // TODO: Implement When step
    return 'pending';
}});

"""
                processed_steps.add(clean_step)

        # Add Then steps
        for then_step in scenario["then"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                # Escape quotes and special characters in the step text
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
    
    # Create a class name from the feature name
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
    
    # Process each scenario to generate step definitions
    processed_steps = set()  # To avoid duplicate step definitions
    
    for i, scenario in enumerate(scenarios):
        scenario_name = scenario["name"]
        # Convert scenario name to a valid C# method name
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
        
        # Add step definitions for this scenario
        for given_step in scenario["given"]:
            # Remove "And " or "But " prefix for step definition matching
            clean_step = given_step
            if given_step.startswith("And "):
                clean_step = given_step[4:]
            elif given_step.startswith("But "):
                clean_step = given_step[4:]
            
            if clean_step not in processed_steps:
                # Create a valid C# method name for the step
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                # Escape quotes in the step text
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
            # Remove "And " or "But " prefix for step definition matching
            clean_step = when_step
            if when_step.startswith("And "):
                clean_step = when_step[4:]
            elif when_step.startswith("But "):
                clean_step = when_step[4:]
            
            if clean_step not in processed_steps:
                # Create a valid C# method name for the step
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                # Escape quotes in the step text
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
            # Remove "And " or "But " prefix for step definition matching
            clean_step = then_step
            if then_step.startswith("And "):
                clean_step = then_step[4:]
            elif then_step.startswith("But "):
                clean_step = then_step[4:]
            
            if clean_step not in processed_steps:
                # Create a valid C# method name for the step
                method_name = clean_step[:20].lower().replace(" ", "_").replace("'", "")
                method_name = ''.join(c for c in method_name if c.isalnum() or c == '_')
                
                # Escape quotes in the step text
                step_text = clean_step.replace("\"", "\\\"")
                
                code += f"""        [Then(@"{step_text}")]
        public void Then_{method_name}()
        {{
            // TODO: Implement Then step
            Assert.fail("Step not yet implemented");
        }}

"""
                processed_steps.add(clean_step)
    
    # Close class and namespace
    code += """    }
}"""
    
    return code
# --- Core Logic for Module/Suite/Test Case Generation ---

def generate_module_structure_prompt(scenario_description: str, project_context: Dict) -> str:
    """
    Create a prompt for generating module structure from brief scenario
    """
    prompt = f"""
    You are an expert QA automation engineer. Based on the following test scenario:
    
    {scenario_description}
    
    Project: {project_context.get('project_name', 'Unknown Project')}
    
    Generate a complete test structure including:
    1. An appropriate module name related to the primary functionality being tested
    2. 3-5 logical test suites that would belong under this module
    3. For each test suite, generate 3-7 specific test cases
    
    For each test case, include:
    - Test case name (descriptive and specific)
    - Brief description of what the test verifies
    - Test steps in the format:
      * Preconditions
      * Actions
      * Expected results
    
    Format the response as a structured JSON object with the following schema:
    {{
        "module": {{
            "name": "string",
            "description": "string"
        }},
        "test_suites": [
            {{
                "name": "string",
                "description": "string",
                "test_cases": [
                    {{
                        "name": "string",
                        "description": "string",
                        "preconditions": ["string"],
                        "actions": ["string"],
                        "expected_results": ["string"]
                    }}
                ]
            }}
        ]
    }}
    
    Ensure comprehensive coverage of functionality, including edge cases and error scenarios.
    """
    return prompt


def process_hierarchical_response(raw_response: str) -> Dict:
    """
    Process and validate the AI-generated hierarchical test structure
    """
    # Extract JSON from response (handles cases where model outputs additional text)
    try:
        # Try to find JSON in the response
        json_start = raw_response.find('{')
        json_end = raw_response.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            json_str = raw_response[json_start:json_end]
            structure = json.loads(json_str)
        else:
            # Fallback to treating the entire response as JSON
            structure = json.loads(raw_response)
    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse JSON response: {e}")
        # Fallback extraction if not valid JSON
        structure = extract_structure_from_text(raw_response)
    
    # Validate structure completeness
    validate_module_structure(structure)
    
    return structure


def extract_structure_from_text(text: str) -> Dict:
    """
    Fallback method to extract structure from text when JSON parsing fails
    """
    # This would implement heuristic parsing of the text output
    # For brevity, returning a minimal structure
    logger.warning("Using fallback text extraction - JSON parsing failed")
    
    return {
        "module": {
            "name": "Extracted Module",
            "description": "Module extracted from text response"
        },
        "test_suites": [
            {
                "name": "Default Suite",
                "description": "Suite extracted from text response",
                "test_cases": [
                    {
                        "name": "Default Test Case",
                        "description": "Extracted from non-JSON response",
                        "preconditions": ["None"],
                        "actions": ["None"],
                        "expected_results": ["None"]
                    }
                ]
            }
        ]
    }


def validate_module_structure(structure: Dict) -> None:
    """
    Validate that the structure contains all required components
    """
    # Check for required keys
    if "module" not in structure:
        raise ValueError("Missing 'module' in generated structure")
    if "test_suites" not in structure:
        raise ValueError("Missing 'test_suites' in generated structure")
    
    # Check module
    if "name" not in structure["module"]:
        raise ValueError("Missing module name")
        
    # Check test suites
    if not structure["test_suites"]:
        raise ValueError("No test suites generated")
        
    for i, suite in enumerate(structure["test_suites"]):
        if "name" not in suite:
            raise ValueError(f"Missing name in test suite {i}")
        if "test_cases" not in suite:
            raise ValueError(f"Missing test cases in suite '{suite.get('name', i)}'")
        
        # Check test cases
        for j, case in enumerate(suite["test_cases"]):
            if "name" not in case:
                raise ValueError(f"Missing name in test case {j} of suite '{suite.get('name', i)}'")


def count_test_cases(structure: Dict) -> int:
    """Count total number of test cases in the structure"""
    return sum(len(suite.get("test_cases", [])) for suite in structure.get("test_suites", []))


# --- API Endpoints ---

@app.post("/api/test-cases/generate")
async def generate_test_case(request: TestCaseGenerationRequest):
    """
    API endpoint for generating test cases from acceptance criteria
    """
    try:

        if request.bdd is not None:
            # BDD to Code conversion mode
            try:
                # Validate that structured_bdd has required structure
                if not request.bdd.get("scenarios"):
                    raise HTTPException(
                        status_code=400, 
                        detail="Invalid BDD structure: missing scenarios"
                    )
                
                # Generate code from structured BDD
                code = generate_test_code(request.bdd, request.language)
                
                return {
                    "code": code,
                    "language": request.language,
                    "feature": request.bdd.get("feature", ""),
                    "scenario_count": len(request.bdd.get("scenarios", []))
                }
                
            except ValueError as e:
                # Handle unsupported language error
                raise HTTPException(status_code=400, detail=str(e))
            except Exception as e:
                logger.error(f"Error generating code from BDD: {str(e)}")
                raise HTTPException(status_code=500, detail=f"Error generating code from BDD: {str(e)}")

        acceptance_criteria = request.acceptance_criteria.strip() if request.acceptance_criteria else None
        if not acceptance_criteria:  # This catches empty strings, whitespace-only strings, and None
            acceptance_criteria = None
        # Generate prompt
        prompt = generate_test_case_prompt(acceptance_criteria, request.project_context, request.tags)
        # print("\n================================\n")
        # print("Prompt:", prompt)
        # Call LLM API
        try:
            response = client.chat.completions.create(
                model=LLM_MODEL,
                messages=[
                    {"role": "system", "content": "You are a senior QA automation engineer embedded in a cross-functional Agile team. Your task is to convert business requirements—provided as user stories, acceptance criteria, or product descriptions—into structured BDD-style test scenarios."}, # You are a Senior QA automation expert who specializes in writing BDD test cases.
                    {"role": "user", "content": prompt}
                ],
                temperature=0.5,
                max_tokens=2000
            )
            # print("\n================================\n")
            # print("LLM Response:", response.choices[0].message.content)
        except Exception as ai_error:
            logger.error(f"AI API Error: {str(ai_error)}")
            raise HTTPException(
                status_code=503, 
                detail="Something went wrong while contacting the AI engine. Please try again in a few moments."
            )
        raw_response = response.choices[0].message.content
        
        # Process response
        structured_bdd = parse_bdd_response(raw_response)
        
        # print("\n================================\n")
        # print("Structured BDD:\n", structured_bdd)

        try:
            validate_bdd_output(structured_bdd)
        except InsufficientContentError as e:
            # suggestions = generate_improvement_suggestions(request.acceptance_criteria, "insufficient_content")
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "We couldn't generate usable test scenarios from the provided description. Please try refining your input or add more context.",
                    "error_type": "insufficient_content",
                    # "suggestions": suggestions,
                    "can_retry": True,
                    "original_input": request.acceptance_criteria
                }
            )

        # Generate code
        code = generate_test_code(structured_bdd, request.language)
        
        # Format BDD for preview
        bdd_preview = format_bdd_for_preview(structured_bdd)
        
        return {
            "bdd": structured_bdd,
            "preview": bdd_preview,
            "code": code,
            "raw_response": raw_response  # For debugging
        }
    except HTTPException:
        # Re-raise HTTP exceptions (including our AI API error)
        raise
    # except Exception as e:
    #     logger.error(f"Error generating test case: {str(e)}")
    #     raise HTTPException(status_code=500, detail=f"Error generating test case: {str(e)}")
    except Exception as e:
        logger.error(f"Error generating test case: {str(e)}")
        # Check if it's a content-related error
        if "no scenarios" in str(e).lower() or "empty" in str(e).lower():
            # suggestions = generate_improvement_suggestions(request.acceptance_criteria, "insufficient_content")
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "We couldn't generate test scenarios from the provided description. Please try refining your input or add more context.",
                    "error_type": "insufficient_content", 
                    # "suggestions": suggestions,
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
        
        # Format Given statements
        for i, given in enumerate(scenario["given"]):
            if i == 0:
                # First Given statement - check if it already has "Given" prefix
                if given.lower().startswith("given "):
                    preview += f"    {given}\n"
                else:
                    preview += f"    Given {given}\n"
            else:
                # Check if the step already has And/But prefix
                if given.lower().startswith(("and ", "but ")):
                    preview += f"    {given}\n"
                else:
                    preview += f"    And {given}\n"
        
        # Format When statements
        for i, when in enumerate(scenario["when"]):
            if i == 0:
                # First When statement - check if it already has "When" prefix
                if when.lower().startswith("when "):
                    preview += f"    {when}\n"
                else:
                    preview += f"    When {when}\n"
            else:
                # Check if the step already has And/But prefix
                if when.lower().startswith(("and ", "but ")):
                    preview += f"    {when}\n"
                else:
                    preview += f"    And {when}\n"
        
        # Format Then statements
        for i, then in enumerate(scenario["then"]):
            if i == 0:
                # First Then statement - check if it already has "Then" prefix
                if then.lower().startswith("then "):
                    preview += f"    {then}\n"
                else:
                    preview += f"    Then {then}\n"
            else:
                # Check if the step already has And/But prefix
                if then.lower().startswith(("and ", "but ")):
                    preview += f"    {then}\n"
                else:
                    # Use "And" for additional Then statements, 
                    # but use "But" if the statement contains negative assertions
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
        
        # Validate language
        if request.language.lower() not in ["javascript", "python"]:
            raise HTTPException(
                status_code=400,
                detail="Language must be 'javascript' or 'python'"
            )
        multiple_test_dict = []
        if request.multipleTest:
            for test in request.multipleTest:
                # Convert the Pydantic model to a dictionary to get all fields
                test_dict = test.model_dump()  # This will include all fields including extra ones
                multiple_test_dict.append(test_dict)
        else:
            multiple_test_dict = None
            
        # Create prompt for LLM
        prompt = create_playwright_prompt(
            test_name=request.test_name,
            test_steps=request.test_steps,
            multiple_test=multiple_test_dict,
            language=request.language,
            page_url=request.page_url,
            additional_context=request.additional_context
        )
        variant_count = len(request.multipleTest) if request.multipleTest is not None else 0
        logger.info(f"Generating {request.language} code for test: {request.test_name} with {variant_count} variants")
        
        # Generate code using LLM
        # generated_code = await generate_code_with_llm(prompt)

        try:
            response = client.chat.completions.create(
                model="gpt-4.1",  # or "gpt-3.5-turbo" for faster/cheaper option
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
                temperature=0.1,  # Low temperature for consistent code generation
                top_p=0.9
            )
        
            generated_code = response.choices[0].message.content.strip()
        
        except Exception as e:
            logger.error(f"Error calling OpenAI API: {str(e)}")
            raise HTTPException(status_code=500, detail=f"LLM generation failed: {str(e)}")
        
        # Optional: Add some basic validation/cleanup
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
            "variant_count": len(request.multipleTest) if request.multipleTest is not None else 0
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error generating Playwright code with LLM: {str(e)}")
        raise HTTPException(
            status_code=500, 
            detail=f"Error generating Playwright code: {str(e)}"
        )
@app.post("/api/test-structure/generate")
async def generate_test_structure(request: TestStructureGenerationRequest):
    """
    API endpoint for generating hierarchical test structure
    """
    try:
        # Create project context
        project_context = {
            "project_id": request.project_id,
            "project_name": request.project_name or f"Project {request.project_id}"
        }
        
        # Generate prompt
        prompt = generate_module_structure_prompt(request.scenario_description, project_context)
        # print("\n================================\n")
        # print("Prompt:", prompt)
        # Call LLM API
        try: 
            response = client.chat.completions.create(
                model=LLM_MODEL,
                messages=[
                    {"role": "system", "content": "You are a QA automation expert who specializes in designing test structures."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=4000
            )
        except Exception as ai_error:
            logger.error(f"AI API Error: {str(ai_error)}")
            raise HTTPException(
                status_code=503, 
                detail="Something went wrong while contacting the AI engine. Please try again in a few moments."
            )
        raw_response = response.choices[0].message.content
        
        # Process response
        structure = process_hierarchical_response(raw_response)
        
        try:
            validate_structure_content(structure)
        except InsufficientContentError as e:
            # suggestions = generate_improvement_suggestions(request.scenario_description, "insufficient_content")
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "We couldn't generate usable test scenarios from the provided description. Please try refining your input or add more context.",
                    "error_type": "insufficient_content",
                    # "suggestions": suggestions,
                    "can_retry": True,
                    "original_input": request.scenario_description
                }
            )

        # Prepare response data
        response_data = {
            "module": structure["module"],
            "test_suites": structure["test_suites"],
            "test_case_count": count_test_cases(structure),
            "raw_response": raw_response  # For debugging
        }
        
        return response_data
    except HTTPException:
        # Re-raise HTTP exceptions (including our AI API error)
        raise
    # except Exception as e:
    #     logger.error(f"Error generating test structure: {str(e)}")
    #     raise HTTPException(status_code=500, detail=f"Error generating test structure: {str(e)}")
    except Exception as e:
        logger.error(f"Error generating test structure: {str(e)}")
        # Check if it's a content-related error
        if any(keyword in str(e).lower() for keyword in ["no test", "empty", "insufficient", "default"]):
            # suggestions = generate_improvement_suggestions(request.scenario_description, "insufficient_content")
            raise HTTPException(
                status_code=422,
                detail={
                    "message": "We couldn't generate test scenarios from the provided description. Please try refining your input or add more context.",
                    "error_type": "insufficient_content",
                    # "suggestions": suggestions, 
                    "can_retry": True,
                    "original_input": request.scenario_description
                }
            )
        raise HTTPException(status_code=500, detail=f"Error generating test structure: {str(e)}")

@app.post("/api/suggestions/improve-input")
async def get_input_improvement_suggestions(request: dict):
    """
    API endpoint to get AI suggestions for improving user input
    """
    try:
        user_input = request.get("input", "")
        context = request.get("context", "test_case")  # or "test_structure"
        
        if not user_input.strip():
            return {
                "suggestions": [
                    "Please provide a description of the functionality you want to test",
                    "Include specific user actions and expected outcomes",
                    "Mention the type of application or system"
                ]
            }
        
        # Generate contextual suggestions using AI
        improvement_prompt = f"""
        The user provided this description for {context} generation: "{user_input}"
        
        This description didn't generate usable test scenarios. Provide 3-5 specific, actionable suggestions to help them improve their input. Focus on:
        1. Adding missing details about user actions
        2. Including expected outcomes/verifications  
        3. Providing more context about the system/feature
        4. Breaking down complex scenarios
        
        Return only the suggestions as a JSON array of strings.
        """
        
        try:
            response = client.chat.completions.create(
                model=LLM_MODEL,
                messages=[
                    {"role": "system", "content": "You are a helpful assistant that provides specific suggestions for improving test descriptions."},
                    {"role": "user", "content": improvement_prompt}
                ],
                temperature=0.3,
                max_tokens=500
            )
            
            ai_suggestions = json.loads(response.choices[0].message.content)
            # print("\n================================\n")
            # print("AI Suggestions:", ai_suggestions)
            return {"suggestions": ai_suggestions}
            
        except Exception:
            # Fallback to generated suggestions
            fallback_suggestions = generate_improvement_suggestions(user_input, "insufficient_content")
            return {"suggestions": fallback_suggestions}
            
    except Exception as e:
        logger.error(f"Error generating suggestions: {str(e)}")
        return {
            "suggestions": [
                "Try adding more specific details about the functionality",
                "Include user actions and expected outcomes", 
                "Provide more context about your application"
            ]
        }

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

@app.post("/api/feedback")
async def collect_feedback(request: FeedbackRequest):
    """
    Collect feedback on generated tests for model improvement
    """
    try:
        # In a real implementation, this would store data to a database
        logger.info(f"Received feedback: {request.rating} stars")
        
        # Placeholder for database storage
        feedback_record = {
            "input": request.original_input,
            "output": request.generated_output,
            "rating": request.rating,
            "comments": request.comments,
            "corrections": request.corrections,
            "timestamp": "current_timestamp"
        }
        
        # TODO: Store in database
        # await db.feedback.insert_one(feedback_record)
        
        # If corrections provided, add to fine-tuning dataset
        if request.corrections:
            # TODO: Implement fine-tuning dataset addition
            # await add_to_fine_tuning_dataset(request.original_input, request.corrections)
            pass
        
        return {"status": "feedback received"}
    
    except Exception as e:
        logger.error(f"Error processing feedback: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Error processing feedback: {str(e)}")


# --- Main entry point ---

if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(app, host=os.getenv("UVICORN_HOST"), port=int(os.getenv("UVICORN_PORT")))
    