# CreatorX Documentation — Knowledge Vault

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


CreatorX is a creator-campaign workspace: discovery, KOL database, campaigns, pipeline/outreach, content, analytics and ROI in Indian Rupees. Live: https://creatorx-m1zk.onrender.com/ · Demo: https://youtu.be/xhrMS3SwgCA · Source: https://github.com/Praveen-kumar625/CreatorX

## Start by reader
- **New developer:** [Overview](PROJECT_OVERVIEW.md) → [Installation](01-getting-started/INSTALLATION.md) → [Login details](01-getting-started/LOGIN_DETAILS.md)
- **Frontend:** [Frontend](03-technical-reference/FRONTEND.md) · **Backend/API:** [Backend](03-technical-reference/BACKEND.md), [API](03-technical-reference/API_REFERENCE.md)
- **Tester:** [Testing](05-testing/README.md) · **DevOps:** [Deployment](06-deployment-and-operations/DEPLOYMENT_GUIDE.md)
- **Maintainer/reviewer:** [Architecture](02-architecture/SYSTEM_ARCHITECTURE.md), [Security](07-security/SECURITY_OVERVIEW.md), [Status](10-project-management/IMPLEMENTATION_STATUS.md), [Debt](09-maintenance/TECHNICAL_DEBT.md)

## Map
`01-getting-started` setup/login/config · `02-architecture` system/data/auth flows · `03-technical-reference` frontend/backend/database/API/integrations · `04-development` workflow/conventions · `05-testing` strategy/gaps · `06-deployment-and-operations` build/CI/ops · `07-security` secrets/RBAC/risks · `08-product-and-user-guides` workflows/roles/FAQ · `09-maintenance` troubleshooting/debt · `10-project-management` status/roadmap/questions · `diagrams/` Mermaid sources.

## Documentation rules
Update docs in the same change as code. Cite source paths, mark unverified claims, never commit secrets, check internal links, and keep this index current. See [Development workflow](04-development/DEVELOPMENT_WORKFLOW.md).

## Complete vault index

Every document and diagram in the vault, grouped by folder. Generated during the docs-vault verification pass; update it in the same commit as any rename.

### 01-getting-started

- [Configuration](01-getting-started/CONFIGURATION.md)
- [First Run](01-getting-started/FIRST-RUN.md)
- [Installation](01-getting-started/INSTALLATION.md)
- [Local Development](01-getting-started/LOCAL_DEVELOPMENT.md)
- [Login Details](01-getting-started/LOGIN_DETAILS.md)
- [Prerequisites](01-getting-started/PREREQUISITES.md)
- [Getting Started](01-getting-started/README.md)
### 02-architecture/ARCHITECTURE_DECISIONS

- [Architecture Decisions](02-architecture/ARCHITECTURE_DECISIONS/README.md)
### 02-architecture

- [Authentication Flow](02-architecture/AUTHENTICATION_FLOW.md)
- [Component Architecture](02-architecture/COMPONENT_ARCHITECTURE.md)
- [Data Flow](02-architecture/DATA_FLOW.md)
- [Directory Structure](02-architecture/DIRECTORY_STRUCTURE.md)
- [Integration Architecture](02-architecture/INTEGRATION_ARCHITECTURE.md)
- [Architecture](02-architecture/README.md)
- [Request Lifecycle](02-architecture/REQUEST_LIFECYCLE.md)
- [System Architecture](02-architecture/SYSTEM_ARCHITECTURE.md)
### 03-technical-reference

- [API Reference](03-technical-reference/API_REFERENCE.md)
- [Auth & Authorization](03-technical-reference/AUTHENTICATION_AND_AUTHORIZATION.md)
- [Backend](03-technical-reference/BACKEND.md)
- [Database](03-technical-reference/DATABASE.md)
- [Error Handling](03-technical-reference/ERROR_HANDLING.md)
- [Frontend](03-technical-reference/FRONTEND.md)
- [Technical Reference](03-technical-reference/README.md)
- [Services & Utilities](03-technical-reference/SERVICES_AND_UTILITIES.md)
- [State Management](03-technical-reference/STATE_MANAGEMENT.md)
- [Third-Party Integrations](03-technical-reference/THIRD_PARTY_INTEGRATIONS.md)
### 04-development

- [Adding an API](04-development/ADDING_AN_API.md)
- [Adding a Component](04-development/ADDING_A_COMPONENT.md)
- [Adding a Feature](04-development/ADDING_A_FEATURE.md)
- [Coding Standards](04-development/CODING_STANDARDS.md)
- [Database Changes](04-development/DATABASE_CHANGES.md)
- [Debugging Guide](04-development/DEBUGGING_GUIDE.md)
- [Development Workflow](04-development/DEVELOPMENT_WORKFLOW.md)
- [Project Conventions](04-development/PROJECT_CONVENTIONS.md)
- [Development](04-development/README.md)
### 05-testing

- [End-to-End Testing](05-testing/END_TO_END_TESTING.md)
- [Integration Testing](05-testing/INTEGRATION_TESTING.md)
- [Known Test Gaps](05-testing/KNOWN_TEST_GAPS.md)
- [Testing](05-testing/README.md)
- [Testing Strategy](05-testing/TESTING_STRATEGY.md)
- [Test Commands](05-testing/TEST_COMMANDS.md)
- [Unit Testing](05-testing/UNIT_TESTING.md)
### 06-deployment-and-operations

- [Backup & Recovery](06-deployment-and-operations/BACKUP_AND_RECOVERY.md)
- [Build Process](06-deployment-and-operations/BUILD_PROCESS.md)
- [CI/CD](06-deployment-and-operations/CI_CD.md)
- [Deployment Guide](06-deployment-and-operations/DEPLOYMENT_GUIDE.md)
- [Environment Matrix](06-deployment-and-operations/ENVIRONMENT_MATRIX.md)
- [Infrastructure](06-deployment-and-operations/INFRASTRUCTURE.md)
- [Monitoring & Logging](06-deployment-and-operations/MONITORING_AND_LOGGING.md)
- [Deployment & Operations](06-deployment-and-operations/README.md)
- [Rollback](06-deployment-and-operations/ROLLBACK_PROCEDURE.md)
### 07-security

- [Authentication Security](07-security/AUTHENTICATION_SECURITY.md)
- [Authorization Rules](07-security/AUTHORIZATION_RULES.md)
- [Data Protection](07-security/DATA_PROTECTION.md)
- [Security](07-security/README.md)
- [Secrets Management](07-security/SECRETS_MANAGEMENT.md)
- [Security Checklist](07-security/SECURITY_CHECKLIST.md)
- [Security Overview](07-security/SECURITY_OVERVIEW.md)
- [Security Risks](07-security/SECURITY_RISKS.md)
### 08-product-and-user-guides

- [FAQ](08-product-and-user-guides/FAQ.md)
- [Feature Guides](08-product-and-user-guides/FEATURE_GUIDES.md)
- [Product & User Guides](08-product-and-user-guides/README.md)
- [User Roles](08-product-and-user-guides/USER_ROLES.md)
- [User Workflows](08-product-and-user-guides/USER_WORKFLOWS.md)
### 09-maintenance

- [Common Failures](09-maintenance/COMMON_FAILURES.md)
- [Known Limitations](09-maintenance/KNOWN_LIMITATIONS.md)
- [Maintenance Guide](09-maintenance/MAINTENANCE_GUIDE.md)
- [Performance](09-maintenance/PERFORMANCE.md)
- [Maintenance](09-maintenance/README.md)
- [Technical Debt](09-maintenance/TECHNICAL_DEBT.md)
- [Troubleshooting](09-maintenance/TROUBLESHOOTING.md)
### 10-project-management

- [Changelog](10-project-management/CHANGELOG.md)
- [Feature Status](10-project-management/FEATURE_STATUS.md)
- [Implementation Status](10-project-management/IMPLEMENTATION_STATUS.md)
- [Open Questions](10-project-management/OPEN_QUESTIONS.md)
- [Project Management](10-project-management/README.md)
- [Release Notes](10-project-management/RELEASE_NOTES.md)
- [Roadmap](10-project-management/ROADMAP.md)
### 99-reference

- [Documentation Quality Gates](99-reference/DOCS_QUALITY_GATES.md)
### (root)

- [Features (evidence-based)](FEATURES.md)
- [Glossary](GLOSSARY.md)
- [Goals and Scope](PROJECT_GOALS_AND_SCOPE.md)
- [Project Overview](PROJECT_OVERVIEW.md)
### assets

- [Documentation Assets](assets/README.md)
### diagrams

- [application-flow.mmd](diagrams/application-flow.mmd)
- [architecture.mmd](diagrams/architecture.mmd)
- [data-flow.mmd](diagrams/data-flow.mmd)
- [deployment.mmd](diagrams/deployment.mmd)
- [system-context.mmd](diagrams/system-context.mmd)
