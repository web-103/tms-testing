"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    const plans = [
      {
        id: 1,
        name: "Free",
        description: "1 Month free Plan",
        is_active: true,
        number_of_qa: 2,
        created_by: 1,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        features:
          '["1 Project / Workspace","Up to 2 QA Users","Test Management – Create up to 15 Test Cases","Execution Suite – Maximum 2 Suites","AI Test Generation – Up to 10 Tests (view only","no editing)","API Runner – Up to 5 Collections (max 10 HTTP requests each)","Defect Management – Track up to 10 Defects"]',
        price: 0,
        numberOfDays: 30,
        organization_id: "ORGID-1",
        stripe_price_id: null,
        slug: "starter-plan",
        access_modules:
          '{"Project":1,"User":2,"TestCases":15,"TestSuites":2,"AI":{"Requests":10,"Edit":false},"APIRunner":{"Collection":5,"HttpRequest":10},"Defect":10,"Integrations":{"jira":false,"UiAutomation":false,"CICD": false},"UiAutomation":{"script":0},"Wiki":false}',
        billing_cycle: "monthly",
      },
      {
        id: 2,
        name: "Essentials",
        description: "Essential Plan Monthly",
        is_active: true,
        number_of_qa: 10,
        created_by: 1,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        features:
          '["Unlimited Projects / Workspaces","Up to 10 QA Users","Unlimited Test Management","Wiki – Manage Project Documentation","Execution Suite – Up to 100 Suites (with edit access)","AI Test Generation – Up to 100 Test Cases","UI Automation – Up to 10 Scripts","API Runner – Unlimited Collections & HTTP Requests","Unlimited Defect Management","Jira Integration", "CICD Integration"]',
        price: 10,
        numberOfDays: 30,
        organization_id: "ORGID-1",
        stripe_price_id: null,
        slug: "pro-plan",
        access_modules:
          '{"Project":"unlimited","User":10,"TestCases":"unlimited","TestSuites":100,"AI":{"Requests":100,"Edit":true},"APIRunner":{"Collection":"unlimited","HttpRequest":"unlimited"},"Defect":"unlimited","Integrations":{"jira":true,"UiAutomation":true,"CICD": true},"UiAutomation":{"script":10},"Wiki":true}',
        billing_cycle: "monthly",
      },
      {
        id: 3,
        name: "Growth",
        description: "Growth Plan Monthly",
        is_active: true,
        number_of_qa: 10,
        created_by: 7,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        features:
          '["Unlimited Projects / Workspaces","Unlimited QA Users","Unlimited Test Management","Wiki – Manage Project Documentation","Unlimited Execution Suite","Unlimited AI Test Generation","Unlimited UI Automation","API Runner – Unlimited Collections & HTTP Requests","Unlimited Defect Management","Jira Integration", "CICD Integration"]',
        price: 100,
        numberOfDays: 30,
        organization_id: "ORGID-1",
        stripe_price_id: null,
        slug: "enterprise-plan",
        access_modules:
          '{"Project":"unlimited","User":"unlimited","TestCases":"unlimited","TestSuites":"unlimited","AI":{"Requests":"unlimited","Edit":true},"APIRunner":{"Collection":"unlimited","HttpRequest":"unlimited"},"Defect":"unlimited","Integrations":{"jira":true,"UiAutomation":true,"CICD": true},"UiAutomation":{"script":"unlimited"},"Wiki":true}',
        billing_cycle: "monthly",
      },
      {
        id: 4,
        name: "Essentials",
        description: "Essential Plan Yearly",
        is_active: true,
        number_of_qa: 10,
        created_by: 1,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        features:
          '["Unlimited Projects / Workspaces","Up to 10 QA Users","Unlimited Test Management","Wiki – Manage Project Documentation","Execution Suite – Up to 100 Suites (with edit access)","AI Test Generation – Up to 100 Test Cases","UI Automation – Up to 10 Scripts","API Runner – Unlimited Collections & HTTP Requests","Unlimited Defect Management","Jira Integration", "CICD Integration"]',
        price: 120,
        numberOfDays: 365,
        organization_id: "ORGID-1",
        stripe_price_id: null,
        slug: "pro-plan",
        access_modules:
          '{"Project":"unlimited","User":10,"TestCases":"unlimited","TestSuites":100,"AI":{"Requests":100,"Edit":true},"APIRunner":{"Collection":"unlimited","HttpRequest":"unlimited"},"Defect":"unlimited","Integrations":{"jira":true,"UiAutomation":true,"CICD": true},"UiAutomation":{"script":10},"Wiki":true}',
        billing_cycle: "yearly",
      },
      {
        id: 5,
        name: "Growth",
        description: "Growth Plan Yearly",
        is_active: true,
        number_of_qa: 10,
        created_by: 7,
        created_at: now,
        updated_at: now,
        deleted_at: null,
        features:
          '["Unlimited Projects / Workspaces","Unlimited QA Users","Unlimited Test Management","Wiki – Manage Project Documentation","Unlimited Execution Suite","Unlimited AI Test Generation","Unlimited UI Automation","API Runner – Unlimited Collections & HTTP Requests","Unlimited Defect Management","Jira Integration", "CICD Integration"]',
        price: 240,
        numberOfDays: 365,
        organization_id: "ORGID-1",
        stripe_price_id: null,
        slug: "enterprise-plan",
        access_modules:
          '{"Project":"unlimited","User":"unlimited","TestCases":"unlimited","TestSuites":"unlimited","AI":{"Requests":"unlimited","Edit":true},"APIRunner":{"Collection":"unlimited","HttpRequest":"unlimited"},"Defect":"unlimited","Integrations":{"jira":true,"UiAutomation":true,"CICD": true},"UiAutomation":{"script":"unlimited"},"Wiki":true}',
        billing_cycle: "yearly",
      },
    ];

    for (const plan of plans) {
      const [existingPlan] = await queryInterface.sequelize.query(
        `SELECT id FROM plan WHERE name = :name AND organization_id = :orgId AND "numberOfDays" = :numDays LIMIT 1`,
        {
          replacements: {
            name: plan.name,
            orgId: plan.organization_id,
            numDays: plan.numberOfDays,
          },
          type: Sequelize.QueryTypes.SELECT,
        }
      );

      if (!existingPlan) {
        await queryInterface.bulkInsert("plan", [
          {
            ...plan,
            created_at: plan.created_at || now,
            updated_at: plan.updated_at || now,
          },
        ]);
      }
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete("plan", {
      organization_id: "ORGID-1",
    });
  },
};
