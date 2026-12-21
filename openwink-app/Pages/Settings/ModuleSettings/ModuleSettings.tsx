import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import IonIcons from "@expo/vector-icons/Ionicons";
import Octicons from "@expo/vector-icons/Octicons";
import Toast from "react-native-toast-message";
import ToggleSwitch from "toggle-switch-react-native";

import {
  AutoConnectStore,
  AuxButtonStore,
  CustomButtonFrequencyStore,
  CustomCommandStore,
  CustomOEMButtonStore,
  CustomWaveStore,
  DeviceMACStore,
  FirmwareStore,
  HeadlightOrientationStore,
  OnboardingStore,
  QuickLinksStore,
  SleepyEyeStore
} from "../../../Storage";
import { ConfirmationModal, LongButton, HeaderWithBackButton } from "../../../Components";
import { useColorTheme } from "../../../hooks/useColorTheme";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import Tooltip from "react-native-walkthrough-tooltip";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";
import Storage from "../../../Storage/Storage";

const moduleSettingsData: Array<{
  pageName: string;
  pageSymbol: string;
  navigationName: string;
}> = [
    {
      pageName: "Wave Delay Settings",
      navigationName: "WaveDelaySettings",
      pageSymbol: "radio-outline",
    },
    {
      pageName: "Sleepy Eye Settings",
      navigationName: "SleepyEyeSettings",
      pageSymbol: "eye-outline"
    },
    {
      pageName: "Customize Button Actions",
      navigationName: "CustomWinkButton",
      pageSymbol: "speedometer-outline",
    },
    {
      pageName: "Customize Auxiliary Buttons",
      navigationName: "AuxButtons",
      pageSymbol: "flash-outline",
    },
    {
      pageName: "Module Debugger",
      navigationName: "Debugger",
      pageSymbol: "bug-outline",
    }
  ]

export function ModuleSettings() {

  const { colorTheme, theme, reset } = useColorTheme();
  const navigate = useNavigation();

  const {
    manager,
    isScanning,
    isConnecting,
    isConnected,
    autoConnectEnabled,
    scanForModule,
    setAutoConnect,
    unpair,
  } = useBleConnection();

  const {
    leftRightSwapped,
    setFirmwareVersion,
    refreshMonitorStatus,
  } = useBleMonitor();

  const {
    enterDeepSleep,
    resetModule,
    swapLeftRight,
  } = useBleCommand();

  const route = useRoute();
  //@ts-ignore
  const { back } = route.params;

  const [accordionOpen, setAccordionOpen] = useState(false);

  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [confirmationType, setConfirmationType] = useState<"sleep" | "delete" | "forget">("sleep");
  const [autoConnectOn, setAutoConnectOn] = useState(autoConnectEnabled);
  const [swapOn, setSwapOn] = useState(leftRightSwapped);

  const [swapTooltipOpen, setSwapTooltipOpen] = useState(false);

  useEffect(() => {
    setSwapOn(leftRightSwapped);
  }, [leftRightSwapped]);

  const deleteStoredModuleData = async () => {

    await resetModule();
    await unpair();
    setFirmwareVersion("");

    AutoConnectStore.disable();
    CustomCommandStore.deleteAll();
    CustomOEMButtonStore.removeAll();
    FirmwareStore.forgetFirmwareVersion();
    SleepyEyeStore.reset("both");
    CustomWaveStore.reset();
    QuickLinksStore.reset();
    CustomButtonFrequencyStore.reset();
    HeadlightOrientationStore.disable();
    OnboardingStore.reset();
    DeviceMACStore.forgetMAC();

    AuxButtonStore.reset();
    await refreshMonitorStatus();
    await reset();

    Toast.show({
      autoHide: true,
      visibilityTime: 8000,
      type: "success",
      text1: "Reset Successful",
      text2: "OpenWink Module successfully reset to factory defaults. All stored settings have been reset."
    });


    setConfirmationOpen(false);

  }

  const putModuleToSleep = async () => {
    if (!isConnected) return;
    const ok = await enterDeepSleep();

    if (ok) {
      Toast.show({
        autoHide: true,
        visibilityTime: 8000,
        type: "success",
        text1: "Sleep Successful",
        text2: "OpenWink Module successfully put into deep sleep. To wake the module, press the retractor button."
      });
    }

    setConfirmationOpen(false);
  }

  const forgetModulePairing = async () => {
    const unpairedOnModule = await unpair();

    if (unpairedOnModule) {
      Toast.show({
        autoHide: true,
        visibilityTime: 8000,
        type: "success",
        text1: "Unpair Successful",
        text2: "OpenWink Module successfully unpaired. Reconnect anytime to pair again.",
      });
    } else {
      Toast.show({
        autoHide: true,
        visibilityTime: 8000,
        type: "info",
        text1: "Removed From Phone Only",
        text2:
          "Module was not connected and still holds its pairing key. Press the retractor button 20x to reset the module before re-pairing.",
      });
    }

    setConfirmationOpen(false);
  }


  const togglePress = async (val: boolean) => {
    setAutoConnectOn(val);
    if (val) {
      AutoConnectStore.enable();
      setAutoConnect(true);
      if (!isConnected && !isConnecting && !isScanning) scanForModule();
    } else {
      AutoConnectStore.disable();
      setAutoConnect(false);
      if (isScanning) await manager.stopDeviceScan();
    }
  }

  const toggleSwap = async (val: boolean) => {
    setSwapOn(val);
    await swapLeftRight();
  }

  const confirmationBody = confirmationType === "sleep" ?
    "To wake the module, press the headlight retractor button." :
    confirmationType === "delete" ?
      "This action is irreversible. All saved settings will be erased." :
      "Connection information will be forgotten, and pairing must take place again.";
  const confirmationHeader = "Are you sure?";


  return (
    <>
      <View style={[theme.moduleSettingsContainer, { rowGap: 20 }]}>
        <HeaderWithBackButton
          backText={back}
          headerText="Module Settings"
          deviceStatus
        />

        <ScrollView
          style={{ width: "100%", flex: 1 }}
          contentContainerStyle={{
            alignItems: "center",
            rowGap: 30,
            paddingTop: 15,
            paddingBottom: 30,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={[theme.homeScreenButtonsContainer, { rowGap: 15 }]}>

          <View style={{ flexDirection: "column", alignItems: "center", justifyContent: "space-evenly", marginTop: -15, marginBottom: 10, }}>
            <View style={[theme.mainLongButtonPressableContainer, { backgroundColor: undefined, padding: 0 }]}>
              <View style={theme.mainLongButtonPressableView}>
                <IonIcons name="infinite-outline" size={25} color={colorTheme.headerTextColor} />

                <Text style={theme.mainLongButtonPressableText}>
                  Auto Connect
                </Text>
              </View>

              <View style={theme.mainLongButtonPressableIcon}>

                <ToggleSwitch
                  onColor={colorTheme.buttonColor}
                  offColor={colorTheme.disabledButtonColor}
                  isOn={autoConnectOn}
                  size="medium"
                  hitSlop={10}
                  circleColor={colorTheme.buttonTextColor}
                  onToggle={(isOn) => { togglePress(!!isOn) }}
                />

              </View>
            </View>


            {/* Disable when no device connected */}
            <View style={[theme.mainLongButtonPressableContainer, { backgroundColor: undefined, padding: 0 }]}>
              <View style={theme.mainLongButtonPressableView}>
                <Octicons name="arrow-switch" size={23} color={colorTheme.headerTextColor} />
                <Text style={theme.mainLongButtonPressableText}>
                  Swap Left and Right
                </Text>
                <Tooltip
                  isVisible={swapTooltipOpen}
                  onClose={() => setSwapTooltipOpen(false)}
                  content={
                    <Text style={theme.tooltipContainerText}>
                      When enabled, Left and Right reference is taken from outside the car, looking at the front.{"\n"}
                      When disabled, Left and Right reference is taken from inside the cabin.{"\n"}
                      Currently, reference is from {!swapOn ? "the cabin" : "outside"}.
                    </Text>
                  }
                  closeOnBackgroundInteraction
                  closeOnContentInteraction
                  placement="bottom"
                  contentStyle={theme.tooltipContainer}
                >
                  <Pressable
                    hitSlop={20}
                    onPress={() => setSwapTooltipOpen(true)}
                  >
                    {
                      ({ pressed }) => (
                        <IonIcons style={{ marginTop: 2 }} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={22} name="help-circle-outline" />
                      )
                    }
                  </Pressable>
                </Tooltip>
              </View>

              <View style={theme.mainLongButtonPressableIcon}>
                <ToggleSwitch
                  disabled={!isConnected}
                  onColor={!isConnected ? colorTheme.disabledButtonColor : colorTheme.buttonColor}
                  offColor={colorTheme.disabledButtonColor}
                  isOn={swapOn}
                  size="medium"
                  hitSlop={10}
                  circleColor={colorTheme.buttonTextColor}
                  onToggle={(isOn) => { toggleSwap(!!isOn) }}
                />
              </View>
            </View>

          </View>


          {
            moduleSettingsData.map((val) => (
              <LongButton
                // @ts-ignore
                onPress={() => navigate.navigate(val.navigationName, { back: route.name, backHumanReadable: "Module Settings" })}
                key={val.pageName}
                icons={{ names: [val.pageSymbol as any, "chevron-forward-outline"], size: [25, 20] }}
                text={val.pageName}
              />
            ))
          }


          {/* PUT MODULE TO SLEEP */}
          <LongButton
            // @ts-ignore
            onPress={() => {
              setConfirmationType("sleep");
              setConfirmationOpen(true);
            }}
            key={"Sleep"}
            icons={{ names: ["moon-outline", "ellipsis-horizontal"], size: [25, 20] }}
            text="Put Module to Sleep"
          />
        </View>

        {/* ADVANCED (DELETE DATA, FORGET MODULE) */}
        <View style={[theme.settingsDropdownContainer, { paddingBottom: accordionOpen ? 10 : 0 }]}>
          {/* OPEN/CLOSE ACCORDIAN */}
          <LongButton
            onPress={() => setAccordionOpen(!accordionOpen)}
            key={"Accordion"}
            icons={{ names: ["alert-outline", accordionOpen ? "chevron-up-outline" : "chevron-down-outline"], size: [25, 20] }}
            text="Danger Zone"
          />

          {
            accordionOpen &&
            <>
              {/* FORGET MODULE */}
              <LongButton
                pressableStyle={{ width: "95%" }}
                onPress={() => {
                  setConfirmationType("forget");
                  setConfirmationOpen(true);
                }}
                key="Forget"
                icons={{ names: ["reload", "ellipsis-horizontal"], size: [25, 20] }}
                text="Forget Module"
              />

              {/* DELETE SETTINGS */}
              <LongButton
                pressableStyle={{ width: "95%" }}
                onPress={() => {
                  setConfirmationType("delete");
                  setConfirmationOpen(true);
                }}
                key="Delete"
                icons={{ names: ["trash-outline", "ellipsis-horizontal"], size: [25, 20] }}
                text="Delete Module Settings"
              />
            </>
          }

        </View>
        </ScrollView>
      </View>


      <ConfirmationModal
        visible={confirmationOpen}
        onRequestClose={() => setConfirmationOpen(false)}
        body={confirmationBody}
        header={confirmationHeader}
        cancelButton="Cancel"
        confirmButton={confirmationType === "sleep" ? "Put to Sleep" : confirmationType === "forget" ? "Forget Module" : "Delete Settings"}
        onConfirm={() => {
          if (confirmationType === "sleep") putModuleToSleep();
          else if (confirmationType === "forget") forgetModulePairing();
          else deleteStoredModuleData();
        }}
        animationType="fade"
        disableConfirmation={confirmationType === "sleep" && !isConnected}
      />

    </>
  )
}