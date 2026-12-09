import {
  generateTelemtCoreConfigTemplateJson,
  validateTelemtCoreConfig
} from "@pasarguard/telemt-config-kit";
import { parseConfigInput } from "./json.js";
import type {
  CoreConfigTemplateResult,
  CoreKit,
  CoreKitValidationIssue,
  CoreKitValidationResult
} from "./types.js";
import type { TelemtCoreConfig } from "@pasarguard/telemt-config-kit";

function mapTelemtIssue(issue: {
  readonly code: string;
  readonly path: string;
  readonly message: string;
}): CoreKitValidationIssue {
  return {
    code: issue.code,
    path: issue.path,
    message: issue.message,
    severity: "error"
  };
}

/**
 * The panel's default MTProto core. Its TLS domain is a placeholder that validation refuses
 * (TELEMT_TLS_DOMAIN_PLACEHOLDER) until the admin enters the site fake TLS imitates.
 */
function createDefaultConfigJson(): CoreConfigTemplateResult {
  return {
    kind: "mtproto",
    configJson: generateTelemtCoreConfigTemplateJson()
  };
}

function validateConfig(input: unknown): CoreKitValidationResult<TelemtCoreConfig> {
  const parsed = parseConfigInput(input);
  if (!parsed.ok) return parsed;

  const result = validateTelemtCoreConfig(parsed.config);
  if (result.ok) {
    return {
      ok: true,
      config: result.config,
      issues: []
    };
  }

  return {
    ok: false,
    issues: result.issues.map(mapTelemtIssue)
  };
}

export const mtprotoKit: CoreKit<TelemtCoreConfig> = {
  kind: "mtproto",
  label: "MTProto",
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
