import { ScrollView, View } from "react-native"
import { useNavigation, useRoute } from "@react-navigation/native";

import { useColorTheme } from "../../hooks/useColorTheme";
import { AboutFooter, LongButton, MainHeader } from "../../Components";
import { SETTINGS_DATA } from "../../helper/Constants";

export function Settings() {

  const { theme } = useColorTheme();

  const navigate = useNavigation();
  const route = useRoute();

  return (
    <View style={theme.tabContainer}>
      <MainHeader text="Settings" logo />

      <ScrollView
        style={{ width: "100%", flex: 1 }}
        contentContainerStyle={{
          alignItems: "center",
          paddingBottom: 95,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View style={theme.homeScreenButtonsContainer}>

          {
            SETTINGS_DATA.map((c, i) => (
              <LongButton
                //@ts-ignore
                onPress={() => navigate.navigate(c.navigationName, { back: route.name })}
                icons={{
                  names: [c.pageSymbol as any, "chevron-forward-outline"],
                  size: [25, 20],
                }}
                text={c.pageName}
                key={c.pageName}
              />
            ))
          }
        </View>


      </ScrollView>

      <AboutFooter />

    </View>
  );
}