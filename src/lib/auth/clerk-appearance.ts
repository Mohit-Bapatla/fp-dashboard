import type { ClerkProvider } from "@clerk/nextjs";
import type { ComponentProps } from "react";

// Clerk renders every step (including verification, recovery and session tasks).
// Use its supported slots so page CSS never has to target generated selectors.
export const clerkAppearance = {
  options: {
    helpPageUrl: "/contact",
    privacyPageUrl: "/privacy",
    termsPageUrl: "/terms",
    logoLinkUrl: "/",
    logoImageUrl: "/mark.svg",
  },
  variables: {
    colorPrimary: "#0c5940",
    colorPrimaryForeground: "#ffffff",
    colorForeground: "#113d32",
    colorBackground: "#fffefa",
    colorInput: "#ffffff",
    colorInputForeground: "#113d32",
    colorNeutral: "#113d32",
    colorMutedForeground: "#4e655b",
    colorWarning: "#984209",
    colorDanger: "#ab3234",
    colorSuccess: "#22653f",
    colorRing: "#993908",
    fontFamily: 'Manrope, "Manrope Fallback", Arial, sans-serif',
    fontFamilyButtons: 'Manrope, "Manrope Fallback", Arial, sans-serif',
    borderRadius: "0.85rem",
  },
  elements: {
    formFieldInput: {
      minHeight: "46px",
      fontSize: "1rem",
      borderRadius: "0.75rem",
    },
    formFieldLabel: { fontWeight: 760, fontSize: ".9rem" },
    formButtonPrimary: {
      minHeight: "46px",
      background: "#0c5940",
      borderRadius: "99px",
      boxShadow: "none",
      fontSize: ".96rem",
      fontWeight: 760,
      ":hover": { background: "#073e2e" },
    },
    socialButtonsBlockButton: {
      minHeight: "46px",
      borderRadius: "99px",
      background: "#fff",
      border: "1px solid #c2d1bf",
      boxShadow: "none",
      ":hover": { background: "#eaf2e3" },
    },
    socialButtonsBlockButtonText: {
      color: "#113d32",
      fontSize: ".93rem",
      fontWeight: 760,
    },
    footerActionLink: {
      fontWeight: 760,
      textDecoration: "underline",
      textUnderlineOffset: "3px",
    },
    formFieldInputShowPasswordButton: { minWidth: "40px", minHeight: "40px" },
    headerTitle: {
      fontFamily: 'Newsreader, "Newsreader Fallback", Georgia, serif',
      fontSize: "clamp(2rem, 4vw, 2.8rem)",
      fontWeight: 550,
      letterSpacing: "-.042em",
      lineHeight: 1.06,
    },
    headerSubtitle: { fontSize: ".95rem", lineHeight: 1.55, color: "#4e655b" },
  },
} satisfies NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;

export const accountPageAppearance = {
  ...clerkAppearance,
  options: {
    ...clerkAppearance.options,
    elevation: "flush" as const,
    autoFocus: false,
  },
  elements: {
    ...clerkAppearance.elements,
    // The page already has a linked wordmark. Keep Clerk's footer and notices.
    logoBox: { display: "none" },
    rootBox: { width: "100%", maxWidth: "100%" },
    cardBox: {
      width: "100%",
      maxWidth: "100%",
      boxShadow: "none",
      border: "none",
      background: "transparent",
    },
    card: {
      width: "100%",
      maxWidth: "100%",
      padding: "0",
      background: "transparent",
      boxShadow: "none",
    },
    footer: {
      background: "transparent",
      marginTop: "1rem",
      paddingInline: "0",
      // Preserve the full vendor notice. Clerk gives the development label
      // a fixed orange independent of the theme's warning color.
      "& [data-clerk-dev-mode-notice]": { color: "#984209" },
    },
  },
} satisfies NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;
