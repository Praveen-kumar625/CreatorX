# Component Architecture

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Client: contexts Auth/Campaign/Workspace (`client/src/*Context.jsx`), shared components (CommandPalette, Toast, Modal, ByokCard, AuthorCredit), lazy pages. Server: auth/rbac/workspace middleware, llm, agents-v2, agent-runtime/conductor, discovery modules, email/scheduler, publish, marketplace, usage-ledger.
