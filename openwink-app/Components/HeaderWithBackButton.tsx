import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextStyle, useWindowDimensions, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useColorTheme } from "../hooks/useColorTheme";
import { useBleConnection } from "../Providers/BleConnectionProvider";

interface IHeaderWithBackButtonProps {
  backText: string;
  headerText: string;
  headerTextStyle?: TextStyle;
  deviceStatus?: boolean;

  pressAction?: (() => void) | undefined;
}

const MAX_HEADER_FONT_SCALE = 1.2;

export function HeaderWithBackButton({ pressAction, backText, headerText, headerTextStyle, deviceStatus }: IHeaderWithBackButtonProps) {
  const { theme, colorTheme } = useColorTheme();
  const { isConnecting, isScanning, isConnected } = useBleConnection();
  const navigation = useNavigation();
  const { width: windowWidth, fontScale } = useWindowDimensions();

  const resolvedHeaderStyle = headerTextStyle ? headerTextStyle : theme.subSettingHeaderText;
  const flattenedHeaderStyle = StyleSheet.flatten(resolvedHeaderStyle);
  const headerFontSize = flattenedHeaderStyle?.fontSize ?? 25;
  const effectiveFontScale = Math.min(fontScale || 1, MAX_HEADER_FONT_SCALE);

  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [measuredBackWidth, setMeasuredBackWidth] = useState<number | null>(null);
  const [measuredHeaderWidth, setMeasuredHeaderWidth] = useState<number | null>(null);

  useEffect(() => {
    setMeasuredBackWidth(null);
  }, [backText, effectiveFontScale]);

  useEffect(() => {
    setMeasuredHeaderWidth(null);
  }, [headerText, headerFontSize, effectiveFontScale]);

  const availableWidth = containerWidth ?? Math.max(0, windowWidth - 30);
  const backTextWidth =
    measuredBackWidth ?? backText.length * 10.5 * effectiveFontScale;
  const headerTextWidth =
    measuredHeaderWidth ?? headerText.length * headerFontSize * 0.56 * effectiveFontScale;

  // Chevron (22) + gaps + optional status icon (21) + margin/safety buffer
  const chromeWidthWithBackText = deviceStatus ? 76 : 48;
  const showBackText =
    Boolean(backText) &&
    backTextWidth + headerTextWidth + chromeWidthWithBackText <= availableWidth;

  return (
    <View
      style={[theme.headerContainer, { columnGap: 10, alignItems: "center" }]}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && w !== containerWidth) setContainerWidth(w);
      }}
    >
      {/* Hidden unconstrained single-line measurer so backText drops first before headerText ever shrinks */}
      <View
        pointerEvents="none"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{
          position: "absolute",
          opacity: 0,
          top: -9999,
          left: 0,
          width: 2000,
          flexDirection: "row",
        }}
      >
        {backText ? (
          <Text
            maxFontSizeMultiplier={MAX_HEADER_FONT_SCALE}
            style={theme.backButtonContainerText}
            onLayout={(e) => setMeasuredBackWidth(e.nativeEvent.layout.width)}
          >
            {backText}
          </Text>
        ) : null}
        <Text
          maxFontSizeMultiplier={MAX_HEADER_FONT_SCALE}
          style={resolvedHeaderStyle}
          onLayout={(e) => setMeasuredHeaderWidth(e.nativeEvent.layout.width)}
        >
          {headerText}
        </Text>
      </View>

      <Pressable
        hitSlop={12}
        style={[theme.backButtonContainer, { flexShrink: 0 }]}
        onPress={() => pressAction ? pressAction() : navigation.goBack()}
      >
        {
          ({ pressed }) => (
            <>
              <IonIcons style={theme.backButtonContainerIcon} name="chevron-back-outline" color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={22} />

              {showBackText ? (
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={MAX_HEADER_FONT_SCALE}
                  style={pressed ? theme.backButtonContainerTextPressed : theme.backButtonContainerText}
                >
                  {backText}
                </Text>
              ) : null}
              {
                deviceStatus ? (
                  isConnected ? (
                    <IonIcons style={theme.backButtonContainerIcon} name="wifi-outline" color="#367024" size={20} />
                  ) : (
                    (isConnecting || isScanning) ?
                      <ActivityIndicator style={theme.backButtonContainerIcon} color={colorTheme.buttonColor} />
                      : (
                        <IonIcons style={theme.backButtonContainerIcon} name="cloud-offline-outline" color="#b3b3b3" size={21} />
                      )
                  )
                ) : <></>
              }
            </>
          )
        }
      </Pressable>

      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.55}
        maxFontSizeMultiplier={MAX_HEADER_FONT_SCALE}
        style={[
          resolvedHeaderStyle,
          {
            flex: 1,
            textAlign: "right",
          }
        ]}
      >
        {headerText}
      </Text>
    </View>
  );
}