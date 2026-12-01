import { StyleSheet } from "react-native";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFBF0" },
  safeArea: { flex: 1 },
  scroll: { flex: 1 },
  scrollContenido: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  pagina: { width: "100%", maxWidth: 440, flexGrow: 1, gap: 16 },
  contentWrapper: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  brandLockup: {
    width: "100%",
    maxWidth: 390,
    alignItems: "center",
    marginBottom: 8,
  },
  brandHeader: { width: "100%", alignItems: "center", flexDirection: "row" },
  chefHat: {
    width: "39%",
    aspectRatio: 143 / 141,
    marginRight: "-8%",
    transform: [{ translateY: 3 }],
  },
  titleLogo: { width: "69%", aspectRatio: 250 / 106 },
  mascota: {
    width: "100%",
    maxWidth: 390,
    aspectRatio: 390 / 262,
    marginBottom: 10,
  },
  brandTagline: {
    color: "#5B1D12",
    fontFamily: "Lobster_400Regular",
    fontSize: 25,
    lineHeight: 31,
    textAlign: "center",
  },
  taglineSkew: { flex: 1, minWidth: 0, transform: [{ rotate: "-5deg" }] },
  taglineRow: {
    width: "100%",
    maxWidth: 360,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 6,
  },
  taglineHeart: { flexShrink: 0, transform: [{ rotate: "8deg" }] },
  copyBlock: { width: "100%", alignItems: "center", paddingHorizontal: 4 },
  title: {
    color: "#5B1D12",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 25,
    lineHeight: 31,
    textAlign: "center",
  },
  description: {
    color: "#6D6D6D",
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    lineHeight: 22,
    marginTop: 8,
    textAlign: "center",
  },
  buttonsWrapper: { width: "100%", gap: 12 },
  textoBoton: { flexShrink: 1, textAlign: "center" },
  footerIcon: { width: 72, height: 60, alignSelf: "center", marginTop: 8 },
});

export function getWelcomeStyles(
  anchoDisponible: number,
  altoDisponible: number,
  fontScale = 1,
  reduccion = 0,
) {
  const anchoPagina = Math.max(0, Math.min(440, anchoDisponible - 40));
  const espacio = Math.min(1, Math.max(0, (altoDisponible - 600) / 300));
  const separacion = Math.round(6 + espacio * 10);
  const fuenteLema = Math.min(
    20 + espacio * 7,
    Math.max(20, anchoPagina * 0.073),
  );
  const anchoMascota = Math.min(anchoPagina, 390, altoDisponible * 0.34);
  const minimoMascota = Math.min(anchoPagina, 100);
  return {
    ...styles,
    scrollContenido: { ...styles.scrollContenido, paddingVertical: separacion },
    pagina: { ...styles.pagina, gap: separacion },
    brandHeader: {
      ...styles.brandHeader,
      maxWidth: Math.min(anchoPagina, 180 + espacio * 180),
      alignSelf: "center" as const,
    },
    brandLockup: { ...styles.brandLockup, marginBottom: 0 },
    mascota: {
      ...styles.mascota,
      maxWidth: Math.max(
        minimoMascota,
        anchoMascota - reduccion * styles.mascota.aspectRatio,
      ),
      marginBottom: 0,
    },
    brandTagline: {
      ...styles.brandTagline,
      fontSize: fuenteLema,
      lineHeight: Math.ceil(fuenteLema * 1.2),
    },
    taglineRow: {
      ...styles.taglineRow,
      paddingVertical: Math.round(espacio * 4),
      marginTop: Math.round(espacio * 4),
    },
    taglineSkew: {
      ...styles.taglineSkew,
      transform: fontScale > 1.3 ? [] : styles.taglineSkew.transform,
    },
    contentWrapper: {
      ...styles.contentWrapper,
      gap: Math.round(6 + espacio * 6),
      paddingVertical: Math.round(espacio * 8),
    },
    title: {
      ...styles.title,
      fontSize: 20 + espacio * 5,
      lineHeight: Math.ceil((20 + espacio * 5) * 1.24),
    },
    description: {
      ...styles.description,
      fontSize: 14 + espacio * 2,
      lineHeight: Math.ceil((14 + espacio * 2) * 1.35),
      marginTop: 4,
    },
    buttonsWrapper: {
      ...styles.buttonsWrapper,
      gap: Math.round(8 + espacio * 4),
    },
    textoBoton: {
      ...styles.textoBoton,
      fontSize: 14 + espacio * 2,
      lineHeight: Math.ceil((14 + espacio * 2) * 1.25),
    },
    footerIcon: {
      ...styles.footerIcon,
      width: 24 + espacio * 48,
      height: 20 + espacio * 40,
      marginTop: 0,
    },
  };
}
