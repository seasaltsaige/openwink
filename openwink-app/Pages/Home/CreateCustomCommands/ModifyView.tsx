
import { FlatList, Modal, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import IonIcons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useRoute } from "@react-navigation/native";
import DragList, { DragListRenderItemInfo } from 'react-native-draglist';
import Toast from "react-native-toast-message";


import { useColorTheme } from "../../../hooks/useColorTheme";
import {
  HeaderWithBackButton,
  TooltipHeader,
  ConfirmationModal,
  ComponentModal,
  ModalBlurBackground,
  UnsavedChangesModal
} from "../../../Components";
import { AUX_ID, AuxButtonStore, CustomCommandStore, CustomOEMButtonStore } from "../../../Storage";
import { DefaultCommandValue, DefaultCommandValueEnglish, MAX_CUSTOM_CMD_SEQUENCE_LENGTH } from "../../../helper/Constants";
import { CommandInput, CommandOutput } from "../../../helper/Types";
import { useBleCommand } from "../../../Providers/BleCommandProvider";
import { useBleConnection } from "../../../Providers/BleConnectionProvider";
import { useBleMonitor } from "../../../Providers/BleMonitorProvider";


export enum ModifyType {
  EDIT,
  CREATE,
}

interface IModifyViewProps {
  type: ModifyType;
  commandName: string;
  onDiscard: () => void;
  onSave: () => void;
}

type CommandChangeData =
  | { name: string }
  | { addCommand: CommandInput }
  | { editCommand: { index: number; command: CommandInput } }
  | { removeCommand: number }
  | { moveCommand: { from: number; to: number } };

export function ModifyView({ type, commandName, onDiscard, onSave }: IModifyViewProps) {
  const { colorTheme, theme } = useColorTheme();
  const insets = useSafeAreaInsets();
  const { updateOEMButtonPresets, setAuxButton } = useBleCommand();
  const { setAux1Action, setAux2Action } = useBleMonitor();
  const { isConnected } = useBleConnection();
  const route = useRoute();
  //@ts-ignore
  const { back } = route.params;
  const [cmdName, setCommandName] = useState("");
  const [command, setCommand] = useState({ name: "", command: [] } as CommandOutput);
  const [undoLog, setUndoLog] = useState([] as Array<CommandOutput>)
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [addComponentVisible, setAddComponentVisible] = useState(false);

  const [addComponentInitialValue, setAddComponentInitialValue] = useState(null as { delay?: number; action?: DefaultCommandValue } | null);
  const [editIndex, setEditIndex] = useState(0);

  useFocusEffect(useCallback(() => {
    const cmd = CustomCommandStore.get(commandName);
    if (cmd !== null) {
      setCommand(cmd);
      setCommandName(cmd.name);
      setUndoLog([cmd]);
    } else setUndoLog([]);
  }, [commandName]));

  const discardChanges = () => {
    setCommand({ name: "", command: [] });
    setCommandName("");
    setUndoLog([]);
    onDiscard();
  }

  const saveCommand = useCallback(async () => {
    const untitledKeys = CustomCommandStore.getKeys((key) => key.toLowerCase().includes("untitled")).map(k => k.split(" ")[1]);
    const parsed = untitledKeys.length > 0 ? untitledKeys.map(k => parseInt(k)).filter(n => !isNaN(n)) : [0];
    const keyCounter = (parsed.length > 0 ? Math.max(...parsed) : 0) + 1;

    const resolvedName = cmdName.length < 1 ? `Untitled ${keyCounter}` : cmdName;
    const finalCommand: CommandOutput = {
      name: resolvedName,
      command: command.command ?? [],
    };

    if ((commandName.length < 1 || commandName !== finalCommand.name) && CustomCommandStore.get(finalCommand.name) !== null) {
      Toast.show({
        type: "error",
        text1: "Duplicate Command Name",
        text2: `A command named "${finalCommand.name}" already exists.`,
        visibilityTime: 3000,
      });
      return;
    }

    // If this view was opened with a pre-existing command name (editing)
    if (commandName.length >= 1)
      CustomCommandStore.editCommand(commandName, finalCommand.name, finalCommand.command!);
    else
      CustomCommandStore.saveCommand(finalCommand.name, finalCommand.command!);

    setUndoLog([]);
    onSave();

    const targetName = commandName.length >= 1 ? commandName : finalCommand.name;

    // UPDATE POTENTIAL CUSTOM BUTTON ACTION
    const allCustomButtons = CustomOEMButtonStore.getAllBy((press) => press.customCommand !== undefined);
    const matchingOEMButtons = allCustomButtons.filter(
      (v) => v.customCommand?.name === targetName
    );

    for (const btnAction of matchingOEMButtons) {
      CustomOEMButtonStore.set(btnAction.presses, finalCommand);

      // After set, if connected, send to device for update
      if (isConnected) {
        const looping = CustomOEMButtonStore.getLooping(btnAction.presses);
        await updateOEMButtonPresets(btnAction.presses, {
          looping,
          presses: btnAction.presses,
          customCommand: finalCommand,
        });
      }
    }

    // UPDATE POTENTIAL AUX BUTTON ACTION
    for (const auxId of [AUX_ID.AUX1, AUX_ID.AUX2]) {
      const auxAction = AuxButtonStore.getAuxButtonAction(auxId);
      if (typeof auxAction === "object" && auxAction.name === targetName) {
        AuxButtonStore.setAuxButtonAction(auxId, finalCommand);
        if (auxId === AUX_ID.AUX1) {
          setAux1Action(finalCommand);
        } else {
          setAux2Action(finalCommand);
        }

        if (isConnected) {
          const loop = AuxButtonStore.getAuxButtonLoop(auxId);
          const switchType = AuxButtonStore.getAuxButtonType(auxId);
          await setAuxButton(auxId, finalCommand, loop, switchType);
        }
      }
    }
  }, [commandName, command, cmdName, isConnected, updateOEMButtonPresets, setAuxButton, setAux1Action, setAux2Action, onSave]);

  const renderDragItem = useCallback(
    ({ isActive, item, index, onDragEnd, onDragStart, separators }: DragListRenderItemInfo<CommandInput>) => {
      const itemIndex = index;

      return (
        <Fragment
          key={`${item.transmitValue}-${item.delay}-${itemIndex}`}>

          <View style={{
            display: "flex",
            flexDirection: "row",
            width: 275,
            alignItems: "center",
            justifyContent: "space-between",
            paddingVertical: 2,
            paddingHorizontal: 10,
            borderStyle: "solid",
            borderColor: isActive ? colorTheme.buttonColor : colorTheme.headerTextColor,
            backgroundColor: colorTheme.backgroundPrimaryColor,
            borderWidth: 1.75,
            borderRadius: 10,
            height: 48,
          }}
          >
            {/* Up down re-order button */}
            <View style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              columnGap: 15,
              paddingVertical: 3,
            }}>
              {
                (command.command?.length ?? 0) > 1 ?

                  <Pressable
                    onPressIn={onDragStart}
                    onPressOut={onDragEnd}
                    hitSlop={10}
                  >
                    {
                      ({ pressed }) =>
                        <MaterialIcons name="drag-indicator" size={23} color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} />
                    }
                  </Pressable>
                  :
                  <></>
              }

              <Pressable
                hitSlop={10}
                onPress={() => {
                  setEditIndex(itemIndex!);
                  setAddComponentInitialValue({ action: item.transmitValue, delay: item.delay });
                  setAddComponentVisible(true);
                }}
              >
                {({ pressed }) => (
                  <Text style={{
                    color: pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                    fontSize: 18,
                    fontFamily: "IBMPlexSans_500Medium"
                  }}>
                    {
                      item.delay ? `${item.delay} ms Delay` : DefaultCommandValueEnglish[item.transmitValue! - 1]
                    }
                  </Text>
                )}
              </Pressable>
            </View>

            <Pressable
              onPress={() => handleCommandChange({ removeCommand: itemIndex! })}
            >
              {({ pressed }) => (
                <IonIcons name="close" color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={24} />
              )}
            </Pressable>

          </View>
        </Fragment>
      )
    }, [command, colorTheme]
  )

  const handleCommandChange = (changeData: CommandChangeData) => {
    setUndoLog((old) => [...old, command]);

    setCommand((oldCommand) => {
      const currentSeq = oldCommand.command ?? [];

      if ("name" in changeData)
        return { ...oldCommand, name: changeData.name };

      if ("addCommand" in changeData) {
        if (currentSeq.length >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH)
          return oldCommand;
        return { ...oldCommand, command: [...currentSeq, changeData.addCommand] };
      }

      if ("removeCommand" in changeData && changeData.removeCommand >= 0)
        return { ...oldCommand, command: currentSeq.toSpliced(changeData.removeCommand, 1) };

      if ("moveCommand" in changeData) {
        const cmdArr = [...currentSeq];
        const c = cmdArr.splice(changeData.moveCommand.from, 1)[0];
        cmdArr.splice(changeData.moveCommand.to, 0, c);
        return { ...oldCommand, command: cmdArr };
      }

      if ("editCommand" in changeData) {
        const modified = currentSeq.toSpliced(changeData.editCommand.index, 1);
        modified.splice(changeData.editCommand.index, 0, changeData.editCommand.command);
        return { ...oldCommand, command: modified };
      }

      return oldCommand;
    });
  };

  const undo = () => {
    const lastCommandState = undoLog.at(-1);
    if (!lastCommandState) return;

    setUndoLog((old) => old.slice(0, -1));
    setCommandName(lastCommandState.name);
    setCommand(lastCommandState);
  }

  // Command length needs to be longer than 1 comamnd, otherwise it doesnt make sense to create
  const canSave = command.command && command.command.length > 1;
  const canUndo = commandName ? undoLog.length > 1 : undoLog.length > 0;

  const listRef = useRef<FlatList<CommandInput> | null>(null);
  useEffect(() => {
    const len = command.command?.length ?? 0;
    listRef.current?.scrollToEnd({ animated: false });
    listRef.current?.scrollToOffset({ offset: (48 + 15) * len });
  }, [command.command?.length]);

  const [unsavedChangesModalOpen, setUnsavedChangesModalOpen] = useState(false);

  const backWithSaveChanges = () => {
    // If changes have been made in any capacity
    if (canUndo || cmdName !== command.name) {
      setUnsavedChangesModalOpen(true);
      // Spawn confirmation modal
      return;
    } else
      discardChanges();
  }


  return (
    <View style={theme.container}>
      {/* MAIN Modify VIEW */}

      <HeaderWithBackButton
        backText={back}
        headerText={type === ModifyType.CREATE ? "Create Command" : "Edit Command"}
        headerTextStyle={{ ...theme.settingsHeaderText, fontSize: 28 }}
        pressAction={backWithSaveChanges}
      />


      <View style={{
        width: "60%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        rowGap: 10,
        marginVertical: 10,
      }}>

        <TooltipHeader
          tooltipContent={
            <Text style={theme.tooltipContainerText}>
              Give your command sequence a memorable name so you can use it quickly from the preset screen, or add it as a button press sequence!
            </Text>
          }
          tooltipTitle="Command Name"
        />
        <TextInput
          style={{
            width: "100%",
            fontSize: 18,
            backgroundColor: colorTheme.backgroundSecondaryColor,
            paddingVertical: 7,
            paddingHorizontal: 1,
            borderRadius: 100,
            color: colorTheme.textColor,
            fontFamily: "IBMPlexSans_400Regular",
            textAlign: "center",
          }}
          onEndEditing={() => {
            if (cmdName !== command.name) {
              handleCommandChange({ name: cmdName });
            }
          }}
          value={cmdName}
          maxLength={16}
          onChangeText={(text) => { setCommandName(text); }}
          placeholder="Enter command name..."
          placeholderTextColor={colorTheme.disabledButtonColor}
        />

      </View>


      <TooltipHeader
        tooltipContent={
          <Text style={theme.tooltipContainerText}>
            Add individual action components to give your sequence a unique, personalized style.
          </Text>
        }
        tooltipTitle="Command Components"
      />


      <View style={{ flex: 1, width: "100%" }}>
        <DragList
          containerStyle={{ flex: 1, width: "100%" }}
          style={{ width: "100%", flex: 1 }}
          contentContainerStyle={{
            width: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            rowGap: 12,
            paddingBottom: 85 + insets.bottom,
          }}

          scrollEnabled
          ref={listRef}
          ListFooterComponent={
            <Pressable
              disabled={(command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH}
              onPress={() => { setAddComponentInitialValue(null); setAddComponentVisible(true); }}
              style={({ pressed }) => ({
                display: "flex",
                width: 275,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                paddingVertical: 8,
                paddingHorizontal: 8,
                paddingLeft: 20,
                height: 48,
                borderStyle: "dashed",
                borderColor: (command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                borderWidth: 1.75,
                borderRadius: 10,
              })}
              hitSlop={10}
              key={"custom-command-add"}
            >
              {
                ({ pressed }) =>
                  <>
                    <Text
                      style={{
                        color: (command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.headerTextColor,
                        fontSize: 18,
                        fontFamily: "IBMPlexSans_500Medium"
                      }}
                    >
                      Add Component
                    </Text>
                    <IonIcons name="add" color={(command.command?.length ?? 0) >= MAX_CUSTOM_CMD_SEQUENCE_LENGTH ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={28} />
                  </>
              }
            </Pressable>
          }
          data={command.command ?? []}
          keyExtractor={(item, index) => `${item.delay}-${item.transmitValue}-${index}`}
          renderItem={renderDragItem}
          onReordered={(from, to) => { handleCommandChange({ moveCommand: { from, to } }); }}
        />

      </View>

      {/* Modify TOOLBAR FOOTER */}
      <View style={{
        zIndex: 10,
        position: "absolute",
        bottom: 0,
        height: "auto",
        padding: 10,
        paddingBottom: 10 + insets.bottom,
        backgroundColor: colorTheme.bottomTabsBackground,
        borderTopLeftRadius: 10,
        borderTopRightRadius: 10,
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-evenly",
        width: "90%",
        alignSelf: "center",
        columnGap: 18,
        boxShadow: "0px -1px 10px rgba(0,0,0,0.2)",
      }}>

        <Pressable
          style={{
            height: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          hitSlop={20}
          disabled={!canSave}
          onPress={saveCommand}
        >
          {({ pressed }) => (
            <>
              <IonIcons name={`save${pressed ? "" : "-outline"}`} color={!canSave ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={25} style={{ height: 30 }} />
              <Text style={{
                color: !canSave ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.textColor,
                fontSize: 9,
                marginTop: -4
              }}>
                Save
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={{
            height: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          disabled={!canUndo}
          hitSlop={20}
          onPress={undo}
        >
          {({ pressed }) => (
            <>
              <MaterialCommunityIcons name="undo-variant" size={27} color={!canUndo ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} />
              <Text style={{
                color: !canUndo ? colorTheme.disabledButtonColor : pressed ? colorTheme.buttonColor : colorTheme.textColor,
                fontSize: 9,
                marginTop: -4
              }}>
                Undo
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          style={{
            height: "auto",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          hitSlop={20}
          onPress={() => setConfirmationVisible(true)}
        >
          {({ pressed }) => (
            <>
              <IonIcons name="refresh" color={pressed ? colorTheme.buttonColor : colorTheme.headerTextColor} size={25} style={{ height: 30 }} />
              <Text style={{
                color: pressed ? colorTheme.buttonColor : colorTheme.textColor,
                fontSize: 9,
                marginTop: -4
              }}>
                Discard
              </Text>
            </>
          )}
        </Pressable>
      </View>

      <ConfirmationModal
        visible={confirmationVisible}
        onRequestClose={() => setConfirmationVisible(false)}
        onConfirm={discardChanges}
        animationType="fade"
        header={"Are you sure?"}
        body={
          `Are you sure you want to discard changes made to ${commandName ? commandName : "this command"}? Any unsaved changes will be lost.`
        }
        cancelButton="Cancel"
        confirmButton={"Discard Changes"}
      />

      <ComponentModal
        onRequestClose={() => { setAddComponentInitialValue(null); setAddComponentVisible(false); }}
        initialValue={addComponentInitialValue}
        visible={addComponentVisible}
        onSelect={({ action, delay }) => {
          if (addComponentInitialValue !== null)
            handleCommandChange({
              editCommand: {
                command: { transmitValue: action, delay, },
                index: editIndex
              }
            })
          else
            handleCommandChange({
              addCommand: {
                delay: (delay && delay > 0) ? delay : undefined,
                transmitValue: action,
              }
            });
          setAddComponentInitialValue(null);
          setAddComponentVisible(false);
        }}
      />

      <UnsavedChangesModal
        cancel={() => setUnsavedChangesModalOpen(false)}
        discardChanges={() => { setUnsavedChangesModalOpen(false); discardChanges(); }}
        saveChanges={() => { saveCommand(); setUnsavedChangesModalOpen(false); }}
        visible={unsavedChangesModalOpen}
      />

    </View>
  )
}