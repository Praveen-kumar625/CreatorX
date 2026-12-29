# State Management

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

React contexts: AuthContext (session retry through cold starts), CampaignContext (selected campaign), WorkspaceContext (current workspace), Toast/Confirm providers. BYOK key in browser localStorage (`client/src/api/byok.js`) — XSS tradeoff documented in security risks.
