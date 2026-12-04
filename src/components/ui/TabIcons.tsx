import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts } from "../../design/tokens";

// Zero-dependency tab glyphs, hand-drawn from Views (same approach as Chevron/ClockIcon)
// so the bar carries no icon-library weight. Each is a filled silhouette that reads at
// ~24px; `color` drives the active/inactive state from the bar.
export type TabIconProps = { size?: number; color: string };

// Home (the coffee shelf) — a roasted bean. The body is a true ellipse (a circle squeezed by
// scaleX, so the outline stays round all the way, not a pill with straight sides). The seam
// runs along the long axis as a gentle S: two arcs cut from large rings of even width, one
// bending right above the middle and one bending left below it, meeting at the centre with
// the same vertical tangent, so the curve flows through without a kink. The seam sits
// outside the squeeze (its curves stay circular) and is stroked in the bar's own colour,
// reading as a cut in either ink.
const BEAN_SQUEEZE = 0.72;
export function BeanIcon({ size = 24, color }: TabIconProps) {
  const d = size * 0.84;
  const c = d / 2;
  const stroke = Math.max(1.6, size * 0.075);
  const R = d * 0.42; // radius of the two rings the seam is cut from
  const L = d * 0.33; // half the seam's length
  const clipW = d * 0.22;
  // Each arc's end sits off-axis by R - √(R² - L²): the angle of the end-to-end chord.
  const seamTilt = (Math.atan((R - Math.sqrt(R * R - L * L)) / L) * 180) / Math.PI;
  const ring = { position: "absolute" as const, width: 2 * R, height: 2 * R, borderRadius: R, borderWidth: stroke, borderColor: colors.background };
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <View style={{ width: d, height: d, transform: [{ rotate: "38deg" }] }}>
        <View style={{ ...StyleSheet.absoluteFill, borderRadius: c, backgroundColor: color, transform: [{ scaleX: BEAN_SQUEEZE }] }} />
        {/* Turned back by the chord's angle, so the S runs along the bean's long axis. */}
        <View style={{ ...StyleSheet.absoluteFill, transform: [{ rotate: `${-seamTilt}deg` }] }}>
          {/* Upper half: the left edge of a ring centred right of the axis, so it bends right. */}
          <View style={{ position: "absolute", top: c - L, left: c - stroke, width: clipW, height: L, overflow: "hidden" }}>
            <View style={[ring, { left: stroke / 2, top: L - R }]} />
          </View>
          {/* Lower half: the right edge of a ring centred left of the axis, so it bends left. */}
          <View style={{ position: "absolute", top: c, left: c + stroke - clipW, width: clipW, height: L, overflow: "hidden" }}>
            <View style={[ring, { left: clipW - 2 * R - stroke / 2, top: -R }]} />
          </View>
        </View>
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
  const d = size * 0.7;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {/* Nudge down a touch — the rotated square optically floats high otherwise. */}
      <View style={{ transform: [{ translateY: size * 0.09 }] }}>
        <View style={{ width: d, height: d, backgroundColor: color, borderRadius: d, borderTopLeftRadius: 2, transform: [{ rotate: "45deg" }] }} />
      </View>
    </View>
  );
}

// Assistant — the app's AI mark. Reuses the ✦ glyph used on every other AI surface.
export function SparkGlyph({ size = 24, color }: TabIconProps) {
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      {/* Raise a touch — the ✦ glyph sits low on its text box. Enlarged with a scale, not a
          bigger font: a larger font overflows the one-line text box and Android clips the
          glyph's lower point, while a scale paints the same, unclipped glyph bigger. */}
      <Text style={{ fontSize: size * 0.96, lineHeight: size, color, includeFontPadding: false, fontFamily: fonts.sansMedium, transform: [{ translateY: -size * 0.08 }, { scale: 1.12 }] }}>✦</Text>
    </View>
  );
}

// Tools — an Erlenmeyer flask (the "science" of brewing): a neck over a wide body.
export function FlaskIcon({ size = 24, color }: TabIconProps) {
  const bodyW = size * 0.82;
  return (
    <View style={[styles.box, { width: size, height: size }]}>
      <View style={{ width: size * 0.22, height: size * 0.28, backgroundColor: color, borderTopLeftRadius: 1.5, borderTopRightRadius: 1.5 }} />
      <View
        style={{
          width: 0,
          height: 0,
          marginTop: -1,
          borderLeftWidth: bodyW / 2,
          borderRightWidth: bodyW / 2,
          borderBottomWidth: size * 0.56,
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
