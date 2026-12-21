import { Platform } from "react-native";
import { BlurView } from "expo-blur";
import { useColorTheme } from "../hooks/useColorTheme";

export function ModalBlurBackground({ children }: React.PropsWithChildren) {
  const { themeName } = useColorTheme();
  const isLightTheme = themeName === "crystalWhite";

  return (
    <BlurView
      style={{
        flex: 1,
        width: "100%",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor:
          Platform.OS === "ios"
            ? isLightTheme
              ? "rgba(0, 0, 0, 0.18)"
              : "rgba(0, 0, 0, 0.35)"
            : undefined,
      }}
      tint={isLightTheme ? "light" : "dark"}
      experimentalBlurMethod="dimezisBlurView"
      intensity={Platform.OS === "ios" ? 30 : 6}
    >
      {children}
    </BlurView>
  );
}