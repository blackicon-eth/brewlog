import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "../../design/tokens";

// Zero-dependency tab glyphs, hand-drawn from Views (same approach as Chevron/ClockIcon)
// so the bar carries no icon-library weight. Each is a filled silhouette that reads at
// ~24px; `color` drives the active/inactive state from the bar.
export type TabIconProps = { size?: number; color: string };

// Home (the coffee shelf) — a roasted bean: a slim tilted oval with its seam as one even,
// gently curved cut. The seam is the edge of a large ring, clipped by the bean, so the cut
// keeps the same width end to end; it's stroked in the bar's own colour, so it reads as a
// cut in both the muted and the active ink.
export function BeanIcon({ size = 24, color }: TabIconProps) {
  const w = size * 0.58;
  const h = size * 0.94;
  const stroke = Math.max(1.6, size * 0.08);
  const ring = h * 1.5;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <View style={{ width: w, height: h, borderRadius: w, backgroundColor: color, overflow: "hidden", transform: [{ rotate: "40deg" }] }}>
        <View
          style={{
            position: "absolute", width: ring, height: ring, borderRadius: ring,
            borderWidth: stroke, borderColor: colors.background,
            top: (h - ring) / 2, left: w * 0.62 - ring,
          }}
        />
      </View>
    </View>
  );
}

// Roasters — a coffee bag: a heat-sealed pouch whose top edge is the sawtooth crimp every
// roastery bag has, with a bean cut into the front as its label. Cut-outs are in the bar's
// own colour, like the bean's seam.
export function BagIcon({ size = 24, color }: TabIconProps) {
  const bodyW = size * 0.7;
  const teeth = 4;
  const toothW = bodyW / teeth;
  const toothH = size * 0.11;
  const beanW = size * 0.22;
  const beanH = size * 0.34;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <View style={{ flexDirection: "row" }}>
        {Array.from({ length: teeth }, (_, i) => (
          <View
            key={i}
            style={{
              width: 0, height: 0,
              borderLeftWidth: toothW / 2, borderRightWidth: toothW / 2, borderBottomWidth: toothH,
              borderLeftColor: "transparent", borderRightColor: "transparent", borderBottomColor: color,
            }}
          />
        ))}
      </View>
      <View
        style={{
          width: bodyW, height: size * 0.74, marginTop: -0.5,
          borderBottomLeftRadius: size * 0.12, borderBottomRightRadius: size * 0.12,
          backgroundColor: color, alignItems: "center", justifyContent: "center",
        }}
      >
        <View style={{ width: beanW, height: beanH, borderRadius: beanW, backgroundColor: colors.background, alignItems: "center", justifyContent: "center", transform: [{ rotate: "35deg" }] }}>
          <View style={{ width: Math.max(1.2, size * 0.05), height: beanH * 0.72, borderRadius: size, backgroundColor: color }} />
        </View>
      </View>
    </View>
  );
}

// Brews — a water droplet (one pour): a rounded square with a single sharp corner up top.
export function DropIcon({ size = 24, color }: TabIconProps) {
  const d = size * 0.62;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {/* Nudge down a touch — the rotated square optically floats high otherwise. */}
      <View style={{ transform: [{ translateY: size * 0.08 }] }}>
        <View style={{ width: d, height: d, backgroundColor: color, borderRadius: d, borderTopLeftRadius: 2, transform: [{ rotate: "45deg" }] }} />
      </View>
    </View>
  );
}

// Assistant — the app's AI mark. Reuses the ✦ glyph used on every other AI surface.
export function SparkGlyph({ size = 24, color }: TabIconProps) {
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {/* Raise a touch — the ✦ glyph sits low on its text box. */}
      <Text style={{ fontSize: size * 0.96, lineHeight: size, color, includeFontPadding: false, fontFamily: fonts.sansMedium, transform: [{ translateY: -size * 0.08 }] }}>✦</Text>
    </View>
  );
}

// Tools — an Erlenmeyer flask (the "science" of brewing): a neck over a wide body.
export function FlaskIcon({ size = 24, color }: TabIconProps) {
  const bodyW = size * 0.72;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <View style={{ width: size * 0.2, height: size * 0.26, backgroundColor: color, borderTopLeftRadius: 1.5, borderTopRightRadius: 1.5 }} />
      <View
        style={{
          width: 0,
          height: 0,
          marginTop: -1,
          borderLeftWidth: bodyW / 2,
          borderRightWidth: bodyW / 2,
          borderBottomWidth: size * 0.5,
          borderLeftColor: "transparent",
          borderRightColor: "transparent",
          borderBottomColor: color,
        }}
      />
    </View>
  );
}

// Settings — a solid cog: a disc ringed by eight teeth.
export function GearIcon({ size = 24, color }: TabIconProps) {
  const disc = size * 0.52;
  const toothW = size * 0.16;
  const toothH = size * 0.2;
  const reach = size * 0.32;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            width: toothW,
            height: toothH,
            borderRadius: 1.5,
            backgroundColor: color,
            transform: [{ rotate: `${i * 45}deg` }, { translateY: -reach }],
          }}
        />
      ))}
      <View style={{ width: disc, height: disc, borderRadius: disc / 2, backgroundColor: color }} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { alignItems: "center", justifyContent: "center" },
});
