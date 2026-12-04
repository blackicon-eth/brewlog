import React from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "./AppText";
import { colors, radii } from "../../design/tokens";

// The forms' photo slots (coffee bags, a roaster's picture): a framed square per photo with
// a remove badge, and a dashed "add" square. Each is a fixed small square (~a third of the
// row) via flexBasis/maxWidth, not flex:1, which would stretch a lone tile to fill the row.
// Hairline borders, not elevation: these restyle on every add/remove and Fabric flickers
// elevation shadows on frequent restyles (see AGENTS.md).

// Hand-drawn "+" — same zero-dep View-based approach as TrashIcon/ArchiveIcon.
function PlusGlyph({ size = 20, color = colors.primary, thickness = 2 }: { size?: number; color?: string; thickness?: number }) {
  const bar = { position: "absolute" as const, backgroundColor: color, borderRadius: thickness };
  return (
    <View style={{ width: size, height: size }}>
      <View style={[bar, { width: size, height: thickness, top: (size - thickness) / 2, left: 0 }]} />
      <View style={[bar, { width: thickness, height: size, left: (size - thickness) / 2, top: 0 }]} />
    </View>
  );
}

// Hand-drawn "×" for the remove badge — two crossed bars, same family as PlusGlyph.
function RemoveGlyph({ size = 12, color = colors.onPrimary, thickness = 1.6 }: { size?: number; color?: string; thickness?: number }) {
  const bar = {
    position: "absolute" as const, width: size, height: thickness, backgroundColor: color,
    borderRadius: thickness, top: (size - thickness) / 2, left: 0,
  };
  return (
    <View style={{ width: size, height: size }}>
      <View style={[bar, { transform: [{ rotate: "45deg" }] }]} />
      <View style={[bar, { transform: [{ rotate: "-45deg" }] }]} />
    </View>
  );
}

export function PhotoTile({ uri, onRemove, removeLabel }: { uri: string; onRemove: () => void; removeLabel: string }) {
  return (
    <View style={styles.tile}>
      <Image source={{ uri }} style={styles.image} />
      <Pressable
        onPress={onRemove}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={removeLabel}
        style={({ pressed }) => [styles.removeBadge, pressed && styles.removeBadgePressed]}
      >
        <RemoveGlyph />
      </Pressable>
    </View>
  );
}

// Dashed frame borrows the "target zone" idiom from the Coffee Compass tool — a cut-out
// waiting to be filled, in the same action-blue as every other affirmative affordance.
export function AddPhotoTile({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.addTile, pressed && styles.addTilePressed]}
    >
      <PlusGlyph />
      <AppText variant="labelSm" style={styles.addLabel}>{label}</AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flexBasis: "31%", flexGrow: 0, maxWidth: "31%", aspectRatio: 1, borderRadius: radii.md, overflow: "hidden",
    borderWidth: 1, borderColor: colors.outlineVariant, backgroundColor: colors.surfaceLowest,
  },
  image: { width: "100%", height: "100%" },
  removeBadge: {
    position: "absolute", top: 5, right: 5, width: 22, height: 22, borderRadius: radii.full,
    backgroundColor: "rgba(44,22,14,0.55)", alignItems: "center", justifyContent: "center",
  },
  removeBadgePressed: { opacity: 0.6 },
  addTile: {
    flexBasis: "31%", flexGrow: 0, maxWidth: "31%", aspectRatio: 1, borderRadius: radii.md, borderWidth: 1.5, borderStyle: "dashed",
    borderColor: colors.primary, backgroundColor: "rgba(0,74,198,0.05)",
    alignItems: "center", justifyContent: "center", gap: 4,
  },
  addTilePressed: { backgroundColor: "rgba(0,74,198,0.12)" },
  // textAlign so a label wider than the tile (e.g. Italian "Aggiungi foto") stays
  // centered under the + instead of left-aligning once it spans the full width.
  addLabel: { color: colors.primary, textAlign: "center", paddingHorizontal: 4 },
});
