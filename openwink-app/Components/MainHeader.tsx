import { Text, View } from "react-native";

import { useColorTheme } from "../hooks/useColorTheme";

export function MainHeader({ text }: { text: string }) {
  const { theme } = useColorTheme();

  return (
    <View style={theme.headerContainer}>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        maxFontSizeMultiplier={1.2}
        style={theme.headerText}
      >
        {text}
      </Text>
    </View>
  )
}