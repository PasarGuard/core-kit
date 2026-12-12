# PasarGuard Core Kit

Browser-safe TypeScript registry facade for PasarGuard core configuration packages.

## Package

```ts
import {
  createCoreConfigTemplate,
  getCoreKit,
  validateCoreConfig
} from "@pasarguard/core-kit";

const template = createCoreConfigTemplate("xray");
const result = validateCoreConfig("xray", template.configJson);
```

## Direct Imports

```ts
import { createDefaultXrayCoreConfigJson } from "@pasarguard/core-kit/xray/generators";
import { generateWireGuardKeyPair } from "@pasarguard/core-kit/wireguard";
import { buildMtprotoProxyLink, generateMtprotoSecret } from "@pasarguard/core-kit/mtproto";
```

## MTProto

The `mtproto` kind wraps `@pasarguard/telemt-config-kit`, whose rules match the PasarGuard panel's. Its template is the
panel's default MTProto core: fake TLS only, with a placeholder TLS domain. Validating the template returns one
`TELEMT_TLS_DOMAIN_PLACEHOLDER` issue at `/censorship/tls_domain` until the domain is replaced. Validation reports every
issue, each with a JSON Pointer path.

## Commands

```powershell
bun install
bun run typecheck
bun run build
bun test
```

## Supported Core Kinds

- `xray`
- `wg`
- `mtproto`
