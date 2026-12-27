import { Linking, Pressable, Text, View } from "react-native";

import { useColorTheme } from "../hooks/useColorTheme";
import { FlyinMiataLogoLongSVG } from "./SVG";

// temp until product page exists
const FM_PRODUCT_URL = "https://flyinmiata.com/";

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
          <Pressable style={{ marginTop: 20, }} hitSlop={10} onPress={() => Linking.openURL(FM_PRODUCT_URL)}>
            {
              ({ pressed }) => (
                <FlyinMiataLogoLongSVG pressed={pressed} pressColor="#334fb4" />
              )
            }
          </Pressable>
        )
      }
    </View>
  )
}