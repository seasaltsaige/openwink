import { Text, View } from "react-native";

import { useColorTheme } from "../hooks/useColorTheme";
import { FlyinMiataLogoLongSVG } from "./SVG";

export function MainHeader({ text, logo }: { text: string, logo?: boolean }) {
  const { theme } = useColorTheme();

  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", }}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={1.2}
        style={[theme.headerText]}
      >
        {text}
      </Text>
      {
        (logo) && (
          <View style={{ marginTop: 20, }}>
            <FlyinMiataLogoLongSVG />
          </View>
        )
      }
    </View>
  )
}