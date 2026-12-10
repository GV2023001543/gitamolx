import { describe, expect, it } from "vitest";
import {
  GITAM_ONLY_ERROR,
  isGitamEmail,
  isListingStatus,
  isProfileComplete,
  isValidIndianPhone,
  LISTING_STATUS_META,
  normalizeIndianPhone,
  validateRollNumber,
} from "@/lib/gitam";

describe("GITAM-only registration", () => {
  it("accepts @student.gitam.edu and @gitam.in", () => {
    expect(isGitamEmail("abc@student.gitam.edu")).toBe(true);
    expect(isGitamEmail("ABC@GITAM.IN")).toBe(true);
    expect(isGitamEmail("  xyz@gitam.in  ")).toBe(true);
  });

  it("rejects Gmail, Outlook, Yahoo and lookalike domains", () => {
    expect(isGitamEmail("abc@gmail.com")).toBe(false);
    expect(isGitamEmail("abc@outlook.com")).toBe(false);
    expect(isGitamEmail("abc@yahoo.com")).toBe(false);
    expect(isGitamEmail("abc@gitam.in.evil.com")).toBe(false);
    expect(isGitamEmail("abc@fakegitam.in")).toBe(false);
    expect(isGitamEmail("abc@student.gitam.edu.com")).toBe(false);
    expect(isGitamEmail("not-an-email")).toBe(false);
  });

  it("uses the exact rejection message from the spec", () => {
    expect(GITAM_ONLY_ERROR).toBe("Only GITAM email addresses are allowed to register.");
  });
});

describe("Indian phone validation", () => {
  it("accepts valid 10-digit mobiles, with or without +91", () => {
    expect(isValidIndianPhone("9876543210")).toBe(true);
    expect(isValidIndianPhone("+91 98765 43210")).toBe(true);
    expect(isValidIndianPhone("919876543210")).toBe(true);
    expect(normalizeIndianPhone("+91-98765-43210")).toBe("9876543210");
  });

  it("rejects invalid numbers", () => {
    expect(isValidIndianPhone("1234567890")).toBe(false); // starts with 1
    expect(isValidIndianPhone("987654321")).toBe(false); // 9 digits
    expect(isValidIndianPhone("98765432101")).toBe(false); // 11 digits
    expect(isValidIndianPhone("")).toBe(false);
  });
});

describe("roll number validation", () => {
  it("accepts reasonable roll numbers without assuming a pattern", () => {
    expect(validateRollNumber("VU21CSEN0100001")).toBeNull();
    expect(validateRollNumber("G12345")).toBeNull();
  });

  it("rejects empty or absurd values", () => {
    expect(validateRollNumber("")).not.toBeNull();
    expect(validateRollNumber("x")).not.toBeNull();
    expect(validateRollNumber("a".repeat(65))).not.toBeNull();
  });
});

describe("profile completeness (listing gate)", () => {
  const base = {
    full_name: "Test Student",
    display_name: "Test Student",
    phone_number: "9876543210",
    roll_number: "VU21CSEN0100001",
  };
  it("is complete with name, valid phone and roll number", () => {
    expect(isProfileComplete(base)).toBe(true);
  });
  it("is incomplete without a valid phone or roll number", () => {
    expect(isProfileComplete(null)).toBe(false);
    expect(isProfileComplete({ ...base, phone_number: "123" })).toBe(false);
    expect(isProfileComplete({ ...base, roll_number: "" })).toBe(false);
    expect(isProfileComplete({ ...base, full_name: "", display_name: "" })).toBe(false);
  });
});

describe("listing status", () => {
  it("only allows the four specified statuses", () => {
    for (const status of ["available", "in_progress", "sold", "unavailable"]) {
      expect(isListingStatus(status)).toBe(true);
    }
    expect(isListingStatus("pending")).toBe(false);
    expect(isListingStatus("")).toBe(false);
  });

  it("has the specified badge labels and purchasability", () => {
    expect(LISTING_STATUS_META.available.label).toBe("Available");
    expect(LISTING_STATUS_META.in_progress.label).toBe("In Progress");
    expect(LISTING_STATUS_META.sold.label).toBe("Sold");
    expect(LISTING_STATUS_META.unavailable.label).toBe("Unavailable");
    expect(LISTING_STATUS_META.available.purchasable).toBe(true);
    expect(LISTING_STATUS_META.sold.purchasable).toBe(false);
    expect(LISTING_STATUS_META.unavailable.purchasable).toBe(false);
  });
});
