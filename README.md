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
import { getInboundFormMetadata, singboxPresets } from "@pasarguard/core-kit/singbox";
import { generateRealityKeyPair } from "@pasarguard/core-kit/singbox/generators";
```

## MTProto

The `mtproto` kind wraps `@pasarguard/telemt-config-kit`, whose rules match the PasarGuard panel's. Its template is the
panel's default MTProto core: fake TLS only, with a placeholder TLS domain. Validating the template returns one
`TELEMT_TLS_DOMAIN_PLACEHOLDER` issue at `/censorship/tls_domain` until the domain is replaced. Validation reports every
issue, each with a JSON Pointer path.

## sing-box

The `singbox` kind wraps `@pasarguard/singbox-config-kit` and checks a config as a PasarGuard node uses it: every inbound
needs a tag, and the panel adds the users. Name inbounds the panel leaves alone in `singboxExcludedInbounds`.

`ok` is `false` only when there is an error. Warnings of a config that can be used are in `issues` next to `ok: true`.

```ts
const result = validateCoreConfig("singbox", json, { singboxVersion: "1.14.10", singboxExcludedInbounds: ["my-socks"] });
```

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
- `singbox`
