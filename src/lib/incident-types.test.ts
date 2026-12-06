import { describe, expect, it } from "vitest";
import {
  INCIDENT_TYPES,
  INCIDENT_TYPE_CONFIGS,
  getIncidentConfig,
  type IncidentContext,
} from "./incident-types";
import { SUPPORTED_LANGUAGES } from "./scam/types";

describe("incident-type configs", () => {
  it("defines a config with fields for every incident type", () => {
    expect(INCIDENT_TYPES.length).toBeGreaterThan(0);

    for (const type of INCIDENT_TYPES) {
      const cfg = INCIDENT_TYPE_CONFIGS[type];
      expect(cfg, `missing config for ${type}`).toBeDefined();
      expect(cfg.type).toBe(type);
      expect(getIncidentConfig(type).type).toBe(type);

      // Every type must expose at least one form question.
      expect(cfg.fields.length, `${type} has no fields`).toBeGreaterThan(0);

      for (const field of cfg.fields) {
        expect(field.name, `${type} field missing a name`).toBeTruthy();
        expect(["text", "textarea", "number", "select"]).toContain(field.type);
        expect(typeof field.required).toBe("boolean");
        // Labels must be localized for every supported language.
        for (const lang of SUPPORTED_LANGUAGES) {
          expect(field.label[lang], `${type}.${field.name} missing ${lang} label`).toBeTruthy();
        }
        if (field.type === "select") {
          expect(field.options?.length ?? 0).toBeGreaterThan(0);
        }
      }
    }
  });

  it("defines steps and evidenceSections for every incident type", () => {
    for (const type of INCIDENT_TYPES) {
      const cfg = INCIDENT_TYPE_CONFIGS[type];

      // Every type must have a checklist and an evidence pack.
      expect(cfg.steps.length, `${type} has no steps`).toBeGreaterThan(0);
      expect(
        cfg.evidenceSections.length,
        `${type} has no evidenceSections`
      ).toBeGreaterThan(0);

      for (const step of cfg.steps) {
        expect(step.stepKey, `${type} step missing stepKey`).toBeTruthy();
        expect(typeof step.build).toBe("function");
        for (const lang of SUPPORTED_LANGUAGES) {
          expect(step.title[lang], `${type}.${step.stepKey} missing ${lang} title`).toBeTruthy();
        }
      }

      for (const section of cfg.evidenceSections) {
        expect(section.key, `${type} section missing a key`).toBeTruthy();
        expect(typeof section.build).toBe("function");
        for (const lang of SUPPORTED_LANGUAGES) {
          expect(
            section.heading[lang],
            `${type}.${section.key} missing ${lang} heading`
          ).toBeTruthy();
        }
      }
    }
  });

  it("renders every step, evidence section, and escalation builder for every language", () => {
    for (const type of INCIDENT_TYPES) {
      const cfg = INCIDENT_TYPE_CONFIGS[type];

      // Fill every declared field so builders take their "value present" paths.
      const answers: Record<string, string> = {};
      for (const field of cfg.fields) {
        answers[field.name] =
          field.type === "select"
            ? field.options?.[0]?.value ?? "sample"
            : field.type === "number"
              ? "5000"
              : "sample value";
      }

      const ctx: IncidentContext = {
        incidentType: type,
        answers,
        paidAtIso: "2026-01-02T03:04:05.000Z",
        rawSourceText: "SMS: Your KYC is expiring, pay now at sbi-kyc-update.xyz",
        phoneNumbers: ["+919820411290"],
        domains: ["sbi-kyc-update.xyz"],
        caseId: "11111111-1111-4111-8111-111111111111",
        createdAtIso: "2026-01-02T03:04:05.000Z",
        steps: cfg.steps.map((step, index) => ({
          stepKey: step.stepKey,
          title: pick(step.title, "en"),
          done: index === 0,
          doneAt: index === 0 ? "2026-01-02T03:04:05.000Z" : null,
        })),
        language: "en",
      };

      for (const lang of SUPPORTED_LANGUAGES) {
        for (const step of cfg.steps) {
          const blocks = step.build(ctx, lang);
          expect(Array.isArray(blocks), `${type}.${step.stepKey}.build`).toBe(true);
          expect(blocks.length, `${type}.${step.stepKey}.build empty`).toBeGreaterThan(0);
        }

        for (const section of cfg.evidenceSections) {
          const blocks = section.build(ctx, lang);
          expect(Array.isArray(blocks), `${type}.${section.key}.build`).toBe(true);
        }

        const escalation = cfg.escalation(ctx, lang);
        expect(Array.isArray(escalation), `${type}.escalation`).toBe(true);
      }
    }
  });
});

function pick(text: { en: string; hi: string; kn: string }, language: "en" | "hi" | "kn") {
  return text[language] || text.en;
}
