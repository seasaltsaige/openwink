import { Text, View, Pressable, Modal } from "react-native";
import DragList, { DragListRenderItemInfo } from "react-native-draglist";
import IonIcons from "@expo/vector-icons/Ionicons";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useColorTheme } from "../hooks/useColorTheme";
import { ModalBlurBackground } from "./ModalBlurBackground";
import { SearchBarFilter } from "./SearchBarFilter";

export type QuickLink = {
  navigation: {
    page: string;
    back: string;
    backHumanReadable: string;
  };
  icon: keyof typeof IonIcons.glyphMap | null;
  title: string;
};

type RouteType = QuickLink & { display: string; visible: boolean; };


const ROUTES: RouteType[] = [
  {
    display: "Module Settings",
    icon: "radio-outline",
    title: "Wave Delay Settings",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "WaveDelaySettings",
    },
    visible: false,
  },
  {
    display: "Module Settings",
    icon: "eye-outline",
    title: "Sleepy Eye Settings",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "SleepyEyeSettings",
    },
    visible: false,
  },
  {
    display: "Module Settings",
    icon: "speedometer-outline",
    title: "Customize Button Actions",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "CustomWinkButton",
    },
    visible: false,
  },
  {
    display: "Module Settings",
    icon: "flash-outline",
    title: "Customize Auxiliary Buttons",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "AuxButtons",
    },
    visible: false
  },
  {
    display: "Module Settings",
    icon: "bug-outline",
    title: "Module Debugger",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "Debugger",
    },
    visible: false
  },
  {
    display: "Settings",
    icon: "information-circle-outline",
    title: "System Information",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "Info",
    },
    visible: false,
  },
  {
    display: "Settings",
    icon: "build-outline",
    title: "Module Settings",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "ModuleSettings",
    },
    visible: false,
  },
  {
    display: "Settings",
    icon: "color-fill-outline",
    title: "Change App Theme",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "Theme",
    },
    visible: false,
  },
  {
    display: "Settings",
    icon: "settings-outline",
    title: "System Profiles",
    navigation: {
      back: "Home",
      backHumanReadable: "Home",
      page: "SettingsProfiles",
    },
    visible: false,
  }
];
type Action =
  | {
    type: "reorder";
    moveData: { from: number; to: number };
  } | {
    type: "toggle";
    link: RouteType,
    moveData?: undefined;
  };

interface IEditQuickLinksModal {
  visible: boolean;
  close: () => void;
  initialLinks: (QuickLink)[];
  defaultLinks: (QuickLink)[];
  onUpdateLinks: (updatedLinks: (QuickLink)[]) => void;
  resetToDefault: () => void;
}

export function EditQuickLinksModal({
  close,
  defaultLinks,
  initialLinks,
  onUpdateLinks,
  visible,
  resetToDefault,
}: IEditQuickLinksModal) {
  const mappedInitialLinks = useMemo(() => initialLinks.map(l => l.title), [initialLinks]);
  const mappedDefaultLinks = useMemo(() => defaultLinks.map(l => l.title), [defaultLinks]);

  const { colorTheme, theme } = useColorTheme();

  const [allLinks, setAllLinks] = useState([] as RouteType[]);
  const [filteredLinks, setFilteredLinks] = useState([] as RouteType[]);

  const onRoutesChange = (
    data: Action,
  ) => {
    if (data.type === "toggle") {
      setAllLinks(prev => {
        const mapped = prev.map(l => l.title === data.link.title ? { ...l, visible: !l.visible } : l);
        return [...mapped.filter(l => l.visible), ...mapped.filter(l => !l.visible)];
      });
      setFilteredLinks(prev => {
        const mapped = prev.map(l => l.title === data.link.title ? { ...l, visible: !l.visible } : l);
        return [...mapped.filter(l => l.visible), ...mapped.filter(l => !l.visible)];
      });
    } else {
      const filteredItemToMove = filteredLinks[data.moveData.from];
      const allLinksIndex = allLinks.findIndex(l => l.title === filteredItemToMove.title);

      setAllLinks((prev) => {
        const spliced = prev.toSpliced(allLinksIndex, 1);
        // 'OK' since filtered links is either the same or smaller than allLinks
        spliced.splice(data.moveData.to, 0, filteredItemToMove);

        return [...spliced.filter(l => l.visible), ...spliced.filter(l => !l.visible)];
      });

      setFilteredLinks((prev) => {
        const spliced = prev.toSpliced(data.moveData.from, 1);
        spliced.splice(data.moveData.to, 0, filteredItemToMove);

        return [...spliced.filter(l => l.visible), ...spliced.filter(l => !l.visible)];
      });

    }
  }

  const setLinkValues = (visibleTitles: string[]) => {
    const mappedLinks = ROUTES.map(r => visibleTitles.includes(r.title) ? { ...r, visible: true } : r);
    const visible = mappedLinks.filter(r => r.visible);
    const hidden = mappedLinks.filter(r => !r.visible);

    setAllLinks([...visible, ...hidden]);
    setFilteredLinks([...visible, ...hidden]);
  }

  useEffect(() => setLinkValues(mappedInitialLinks), [mappedInitialLinks]);

  const resetToStart = () => setLinkValues(mappedDefaultLinks);
  const __saveLinksOnClose = () => {
    onUpdateLinks(allLinks.filter(l => l.visible).map(l => ({ icon: l.icon, navigation: l.navigation, title: l.title })));
    close();
  };

  const renderDragItem = useCallback(
    ({
      isActive,
      item,
      index,
      onDragEnd,
      onDragStart,
    }: DragListRenderItemInfo<RouteType>) => {


      return (
        <View style={{
          width: "100%",
          padding: 13,
          paddingHorizontal: 13,
          borderRadius: 10,
          backgroundColor: colorTheme.backgroundPrimaryColor,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <View style={{
            flex: 1,
            marginRight: 8,
            flexDirection: "row",
            alignItems: "center",
            columnGap: 10,
          }}>
            <Pressable
              onPressIn={onDragStart}
              onPressOut={onDragEnd}
              hitSlop={10}
            >
              {
                ({ pressed }) => (
                  <MaterialIcons name="drag-indicator" size={22} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} />
                )
              }
            </Pressable>

            <View style={{ flexDirection: "row", alignItems: "center", columnGap: 7, flexShrink: 1 }}>
              <View
                style={{
                  height: 30,
                  width: 30,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: `${colorTheme.disabledButtonColor}4D`,
                  borderRadius: 7,
                }}
              >
                <IonIcons
                  name={item.icon!}
                  size={19}
                  color={colorTheme.textColor}
                />
              </View>
              <View style={{
                alignItems: "flex-start",
                flexShrink: 1,
              }}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={{
                    color: colorTheme.textColor,
                    fontFamily: "IBMPlexSans_500Medium"
                  }}
                >
                  {item.title}
                </Text>
                <Text style={{
                  color: item.visible ? colorTheme.disabledButtonColor : `${colorTheme.disabledButtonColor}80`,
                  fontFamily: "IBMPlexSans_400Regular"
                }}>
                  {item.visible ? "Visible on home page" : "Hidden from home page"}
                </Text>
              </View>

            </View>
          </View>

          <Pressable
            hitSlop={20}
            onPress={() => onRoutesChange({ type: "toggle", link: item })}
          >
            {
              ({ pressed }) => (
                <IonIcons color={pressed ? colorTheme.buttonColor : colorTheme.textColor} size={19} style={{ marginRight: 5, }} name={item.visible ? "eye-outline" : "eye-off-outline"} />
              )
            }
          </Pressable>
        </View>
      )

    }, []);

  return (
    <Modal
      onRequestClose={__saveLinksOnClose}
      transparent
      animationType="fade"
      visible={visible}
    >
      <ModalBlurBackground>
        <View
          style={{
            alignItems: "center",
            justifyContent: "flex-start",
            paddingVertical: 15,
            paddingHorizontal: 20,
            rowGap: 15,
            backgroundColor: colorTheme.backgroundSecondaryColor,
            width: "90%",
            borderRadius: 15,
            boxShadow: "0 3 5px rgba(0, 0, 0, 0.2)"
          }}
        >

          <View style={{
            width: "100%",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}>
            <Text
              style={{
                fontFamily: "IBMPlexSans_700Bold",
                color: colorTheme.headerTextColor,
                fontSize: 22,
              }}
            >
              Edit Quick Links
            </Text>

            <Pressable
              hitSlop={10}
              onPress={__saveLinksOnClose}
            >
              {
                ({ pressed }) => (
                  <IonIcons name="close-outline" size={25} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} />
                )
              }
            </Pressable>
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              columnGap: 10,
              width: "100%",
            }}
          >
            <Pressable
              hitSlop={10}
              onPress={resetToDefault}
            >
              {
                ({ pressed }) =>
                  <View style={{
                    alignItems: "center",
                  }}>
                    <IonIcons name="refresh-outline" color={pressed ? colorTheme.buttonColor : colorTheme.textColor} size={25} />
                    <Text style={{
                      marginTop: -2,
                      fontSize: 10,
                      color: pressed ? colorTheme.buttonColor : colorTheme.textColor,
                      fontFamily: "IBMPlexSans_500Medium"
                    }}>
                      Reset
                    </Text>
                  </View>
              }
            </Pressable>
            <SearchBarFilter
              useFilters={false}
              filterables={allLinks}
              searchFilterKey="title"
              onFilterTextChange={() => { }}
              placeholderText="Filter by page name..."
              onFilteredItemsUpdate={(filteredRoutes) => {
                setFilteredLinks(filteredRoutes);
              }}
              backgroundColor={colorTheme.backgroundPrimaryColor}
            />
          </View>

          <View
            style={{
              width: "100%",
              height: 225
            }}
          >
            <DragList
              data={filteredLinks}
              keyExtractor={(item) => `${item.title}-draggable`}
              renderItem={renderDragItem}
              scrollEnabled
              contentContainerStyle={{ rowGap: 12, alignItems: "center" }}
              onReordered={(from, to) => {
                onRoutesChange({ type: "reorder", moveData: { from, to } });
              }}
            />
          </View>

          <View style={{
            width: "100%",
            marginTop: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}>

            <Text style={{
              color: colorTheme.textColor,
              fontFamily: "IBMPlexSans_500Medium",
              fontSize: 12,
            }}>
              Changes are saved automatically
            </Text>

            <Text style={{
              padding: 3,
              paddingHorizontal: 7,
              backgroundColor: colorTheme.backgroundSecondaryColor,
              fontSize: 12,
              borderRadius: 6,
              color: colorTheme.textColor,

              fontFamily: "IBMPlexSans_500Medium",
            }}>
              {allLinks.filter(r => r.visible).length} of {ROUTES.length} visible
            </Text>
          </View>

        </View>
      </ModalBlurBackground>
    </Modal>
  );
}
