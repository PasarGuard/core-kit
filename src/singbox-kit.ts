import { createDefaultSingboxConfig, validateSingboxConfig } from "@pasarguard/singbox-config-kit";
import { parseConfigInput } from "./json.js";
import type {
  CoreConfigTemplateResult,
  CoreKit,
  CoreKitValidationIssue,
  CoreKitValidationOptions,
  CoreKitValidationResult
} from "./types.js";
import type { Issue, SingboxConfig } from "@pasarguard/singbox-config-kit";

function mapSingboxIssue(issue: Issue): CoreKitValidationIssue {
  return {
    code: issue.code,
    path: issue.path,
    message: issue.message,
    severity: issue.severity
  };
}

/** One VLESS REALITY inbound with new keys. It needs no domain and no certificate. */
function createDefaultConfigJson(): CoreConfigTemplateResult {
  return {
    kind: "singbox",
    configJson: JSON.stringify(createDefaultSingboxConfig(), null, 2)
  };
}

function validateConfig(
  input: unknown,
  options: CoreKitValidationOptions = {}
): CoreKitValidationResult<SingboxConfig> {
  const parsed = parseConfigInput(input);
  if (!parsed.ok) return parsed;

  const config = parsed.config as SingboxConfig;
  const issues = validateSingboxConfig(config, {
    target: "pasarguard-node",
    version: options.singboxVersion,
    excludedInbounds: options.singboxExcludedInbounds
  });

  if (issues.some((issue) => issue.severity === "error")) {
    return { ok: false, issues: issues.map(mapSingboxIssue) };
  }

  return { ok: true, config, issues: issues.map(mapSingboxIssue) };
}

export const singboxKit: CoreKit<SingboxConfig> = {
  kind: "singbox",
  label: "sing-box",
  browserSafe: true,
  capabilities: {
    coreConfigTemplate: true,
    rawConfigValidation: true,
    keyGeneration: true,
    formDrafts: true,
    clientLinks: true
  },
  createDefaultConfigJson,
  validateConfig
};
