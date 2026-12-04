import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppText } from "./AppText";
import { colors, radii, shadows, spacing } from "../../design/tokens";

export type FabProps = {
  label: string;
  onPress: () => void;
  // Icon-only circular variant (a bare "+"). The pill keeps its label; `round` drops
  // the text to a single blue disc — the label still names the button for screen readers.
  round?: boolean;
  /** Leading glyph — "plus" (default) for add/log actions, "copy" for clone/duplicate. */
  icon?: "plus" | "copy";
  /** On a screen without the tab bar the button sits over the system navigation area:
   *  lift it by that inset so it keeps the same clearance it has above the tab bar. */
  noTabBar?: boolean;
};

const EDGE_GAP = 24;

// Primary action, anchored bottom-right within thumb reach. The "+" is the one place the
// action blue takes over the warm canvas — as a labeled pill, or a bare circular disc.
export function Fab({ label, onPress, round = false, icon = "plus", noTabBar = false }: FabProps) {
  const insets = useSafeAreaInsets();
  const bottom = EDGE_GAP + (noTabBar ? insets.bottom : 0);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [round ? styles.fabRound : styles.fab, { bottom }, pressed && styles.pressed]}
    >
      <View style={round ? styles.plusWrapRound : styles.plusWrap}>
        {icon === "copy" ? (
          <CopyGlyph />
        ) : (
          <>
            {/* Hand-drawn "+" from two bars — pixel-centred regardless of font metrics. */}
            <View style={[styles.plusH, round && styles.plusHRound]} />
            <View style={[styles.plusV, round && styles.plusVRound]} />
          </>
        )}
      </View>
      {round ? null : <AppText variant="labelMd" style={styles.label}>{label}</AppText>}
    </Pressable>
  );
}

// Classic two-sheets copy glyph, drawn from View borders like the app's other icons.
// The front sheet is button-blue filled so it occludes the back sheet's corner.
function CopyGlyph() {
  const sheet = {
    position: "absolute" as const,
    width: 12,
    height: 14,
    borderWidth: 2,
    borderColor: colors.onPrimary,
    borderRadius: 3,
  };
  return (
    <>
      <View style={[sheet, { top: 0, right: 0 }]} />
      <View style={[sheet, { bottom: 0, left: 0, backgroundColor: colors.primary }]} />
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: "absolute",
    right: spacing.container,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingLeft: 16,
    paddingRight: 22,
    paddingVertical: 15,
    ...shadows.fab,
  },
  fabRound: {
    position: "absolute",
    right: spacing.container,
    width: 58,
    height: 58,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    ...shadows.fab,
  },
  pressed: { opacity: 0.94, transform: [{ translateY: 1 }] },
  plusWrap: { width: 18, height: 18, alignItems: "center", justifyContent: "center" },
  plusWrapRound: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  plusH: { position: "absolute", width: 14, height: 2, borderRadius: 1, backgroundColor: colors.onPrimary },
  plusV: { position: "absolute", width: 2, height: 14, borderRadius: 1, backgroundColor: colors.onPrimary },
  // Thicker, longer bars so the "+" holds its own inside the larger disc.
  plusHRound: { width: 20, height: 2.5, borderRadius: 1.5 },
  plusVRound: { width: 2.5, height: 20, borderRadius: 1.5 },
  label: { color: colors.onPrimary },
});
