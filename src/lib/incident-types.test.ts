import { describe, expect, it } from "vitest";
import {
  INCIDENT_TYPES,
  INCIDENT_TYPE_CONFIGS,
  getIncidentConfig,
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
});
