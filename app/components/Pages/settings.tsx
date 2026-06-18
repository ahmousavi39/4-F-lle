import React, { useState, useRef, useMemo } from 'react';
import { View, StyleSheet, Alert, Modal, Animated, PanResponder, Easing, TouchableOpacity, Linking } from 'react-native';
import { Text } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { setLanguage, setSoundEnabled, loadSoundSettings } from '../../../features/settings/settingsSlice';
import { loadData, resetData } from '../../../features/item/itemSlice';
import { useAppDispatch, useAppSelector } from '../../hook';
import { selectLanguage, selectSoundEnabled } from '../../../features/settings/settingsSlice';
import { SelectList } from 'react-native-dropdown-select-list';
import { useTheme } from '../../theme';
import { FontAwesome } from '@expo/vector-icons';
import { useTranslation } from '../../i18n/useTranslation';
import { useRTL } from '../../i18n/useTranslation';

export function Settings() {
  const dispatch = useAppDispatch();
  const language = useAppSelector(selectLanguage);
  const soundEnabled = useAppSelector(selectSoundEnabled);
  const [modalVisible, setModalVisible] = useState(false);
  const { mode, setMode, theme } = useTheme();
  const t = useTranslation();
  const { dirStyle } = useRTL();
  const styles = getStyles(theme);

  // Theme toggle animation setup
  const knobStartValue = useRef(0);
  const knobX = useRef(new Animated.Value(mode === 'dark' ? 1 : 0)).current;
  const knobWidth = 30;
  const containerWidth = 150;
  const maxTranslateX = containerWidth - knobWidth - 10;

  // Sound toggle animation setup
  const soundKnobStartValue = useRef(0);
  const soundKnobX = useRef(new Animated.Value(soundEnabled ? 1 : 0)).current;

  const data = useMemo(
    () => require('../../../assets/languages.json'), // better to keep language list separate
    []
  );

  const toggleTheme = (toDark: boolean) => {
    const newMode = toDark ? 'dark' : 'light';
    setMode(newMode);

    Animated.timing(knobX, {
      toValue: toDark ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.circle),
      useNativeDriver: false,
    }).start();
  };

  const toggleSound = (toEnabled: boolean) => {
    dispatch(setSoundEnabled(toEnabled));

    Animated.timing(soundKnobX, {
      toValue: toEnabled ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.circle),
      useNativeDriver: false,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        knobX.stopAnimation((value) => {
          knobStartValue.current = value;
        });
      },
      onPanResponderMove: (_, gesture) => {
        const newVal = knobStartValue.current + gesture.dx / maxTranslateX;
        knobX.setValue(Math.max(0, Math.min(1, newVal)));
      },
      onPanResponderRelease: () => {
        knobX.stopAnimation((currentValue) => {
          const toDark = currentValue > 0.5;
          toggleTheme(toDark);
        });
      },
    })
  ).current;

  const soundPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        soundKnobX.stopAnimation((value) => {
          soundKnobStartValue.current = value;
        });
      },
      onPanResponderMove: (_, gesture) => {
        const newVal = soundKnobStartValue.current + gesture.dx / maxTranslateX;
        soundKnobX.setValue(Math.max(0, Math.min(1, newVal)));
      },
      onPanResponderRelease: () => {
        soundKnobX.stopAnimation((currentValue) => {
          const toEnabled = currentValue > 0.5;
          toggleSound(toEnabled);
        });
      },
    })
  ).current;

  const toResetData = () => {
    // Reset all question data and clear navigation history
    // Language and sound preferences are preserved
    dispatch(resetData());
    dispatch(loadData());
    setModalVisible(false);
  }

  const toSelectLanguage = async (lang) => {
    dispatch(setLanguage({ key: lang }));
  }

  const openPrivacyPolicy = () => {
    Linking.openURL('https://dievierfaelle.ahmousavi.com/policy');
  }

  const openTermsOfUse = () => {
    Linking.openURL('https://dievierfaelle.ahmousavi.com/terms');
  }

  // Load sound settings on component mount
  React.useEffect(() => {
    dispatch(loadSoundSettings());
  }, [dispatch]);

  // Update sound toggle animation when soundEnabled changes
  React.useEffect(() => {
    Animated.timing(soundKnobX, {
      toValue: soundEnabled ? 1 : 0,
      duration: 250,
      easing: Easing.out(Easing.circle),
      useNativeDriver: false,
    }).start();
  }, [soundEnabled, soundKnobX]);

  return (
    <>
      <SafeAreaProvider>
        <SafeAreaView style={[modalVisible ? styles.containerDisabled : styles.container, dirStyle]}>
          
          {/* Theme toggle - separate row */}
          <View style={styles.themeRow}>
            <TouchableOpacity
              onPress={() => toggleTheme(mode === 'light')}
              style={[
                styles.toggleContainer,
                { backgroundColor: mode === 'dark' ? '#7c3aed' : theme.inputBackground },
              ]}
            >
              <Animated.View
                {...panResponder.panHandlers}
                style={[
                  styles.toggleKnob,
                  {
                    transform: [
                      {
                        translateX: knobX.interpolate({
                          inputRange: [0, 1],
                          outputRange: [5, maxTranslateX],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <FontAwesome
                  name={mode === 'dark' ? 'moon-o' : 'sun-o'}
                  size={16}
                  color={mode === 'dark' ? '#a78bfa' : '#f59e0b'}
                />
              </Animated.View>
            </TouchableOpacity>
          </View>

          {/* Language selector and Sound toggle - same row */}
          <View style={styles.mainRow}>
            {/* Language selector - left side */}
            <View style={styles.languageSection}>
              <SelectList
                setSelected={(lang) => toSelectLanguage(lang)}
                data={data}
                defaultOption={data.find(lang => lang.key === language.key)}
                boxStyles={styles.input}
                dropdownStyles={styles.dropdown}
                inputStyles={styles.selectionText}
                dropdownTextStyles={styles.selectionText}
                searchicon={<View style={styles.searchIconContainer}><FontAwesome name="search" size={16} color={theme.inputText} /></View>}
                arrowicon={<FontAwesome name="chevron-down" size={14} color={theme.text} />}
                closeicon={<FontAwesome name="chevron-up" size={14} color={theme.text} />}
                search={true}
                searchPlaceholder=""
                placeholder={t.selectLanguage}
                save="key"
              />
            </View>

            {/* Sound toggle - right side */}
            <View style={styles.soundToggleSection}>
              <TouchableOpacity
                onPress={() => toggleSound(!soundEnabled)}
                style={[
                  styles.toggleContainer,
                  { backgroundColor: soundEnabled ? '#10b981' : theme.inputBackground },
                ]}
              >
                <Animated.View
                  {...soundPanResponder.panHandlers}
                  style={[
                    styles.toggleKnob,
                    {
                      transform: [
                        {
                          translateX: soundKnobX.interpolate({
                            inputRange: [0, 1],
                            outputRange: [5, maxTranslateX],
                          }),
                        },
                      ],
                    },
                  ]}
                >
                  <FontAwesome
                    name={soundEnabled ? 'volume-up' : 'volume-off'}
                    size={14}
                    color={soundEnabled ? '#10b981' : theme.inputText}
                  />
                </Animated.View>
              </TouchableOpacity>
            </View>
          </View>


          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <View style={styles.reset}>
              <Text style={styles.text}>{t.resetData}</Text>
            </View>
          </TouchableOpacity>

          {/* Privacy Policy and Terms of Use Links */}
          <View style={styles.linksContainer}>
            <TouchableOpacity onPress={openPrivacyPolicy} style={styles.linkButton}>
              <Text style={styles.linkText}>{t.privacyPolicy}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={openTermsOfUse} style={styles.linkButton}>
              <Text style={styles.linkText}>{t.termsOfUse}</Text>
            </TouchableOpacity>
          </View>

          <Modal
            animationType="fade"
            transparent={true}
            visible={modalVisible}
            onRequestClose={() => {
              Alert.alert('Modal has been closed.');
              setModalVisible(!modalVisible);
            }}>
            <View style={styles.centeredView}>
              <View style={styles.modalView}>
                <Text style={styles.modalText}>{t.resetConfirmationText}</Text>
                <View style={styles.buttonContainer}>
                  <TouchableOpacity onPress={toResetData}>
                    <View style={styles.resetData}>
                      <Text style={styles.text}>{t.resetData}</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <View style={styles.cancle}>
                      <Text style={styles.cancleText}>{t.cancel}</Text>
                    </View>
                  </TouchableOpacity>

                </View>
              </View>
            </View>
          </Modal>

        </SafeAreaView>
      </SafeAreaProvider>
    </>
  );
}

function getStyles(theme) {
  return StyleSheet.create({
    container: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 10,
      paddingTop: 50,
      backgroundColor: theme.background,
    },
    containerDisabled: {
      flex: 1,
      justifyContent: 'center',
      paddingHorizontal: 10,
      paddingTop: 50,
      backgroundColor: theme.disBackground,
      filter: "brightness(50%)"
    },
    button: {
      alignItems: 'center',
      padding: 10,
      margin: 5,
    },
    text: {
      color: theme.cardText,
    },
    countContainer: {
      alignItems: 'center',
      padding: 10,
    },
    reset: {
      backgroundColor: theme.error,
      alignItems: 'center',
      padding: 10,
      margin: 5,
      // marginVertical: 15,
      borderRadius: 10,
    },
    centeredView: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.6)',
    },
    modalView: {
      margin: 15,
      backgroundColor: theme.background,
      borderRadius: 20,
      padding: 15,
      shadowColor: theme.shadow,
      width: "90%",
      shadowOpacity: 0.25,
      shadowRadius: 4,
    },
    modalText: {
      marginBottom: 15,
      textAlign: 'left',
      color: theme.text,
    },
    buttonContainer: {
      flexDirection: "row",
      marginLeft: "auto",
      marginTop: 10
    },
    cancle: {
      padding: 10,
      width: "100%",
    },
    cancleText: {
      color: theme.secondary,
      opacity: 0.7
    },
    resetData: {
      padding: 10,
      backgroundColor: theme.error,
      width: "100%",
      borderRadius: 5,
    },
    input: {
      height: 43,
      borderColor: theme.inputBorder,
      borderWidth: 0.5,
      paddingHorizontal: 8,
      width: '100%',
      backgroundColor: theme.inputBackground,
      borderRadius: 10,
      color: theme.text,
    },
    topRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 5,
    },
    soundRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 5,
      marginVertical: 15,
    },
    settingLabel: {
      fontSize: 15,
      color: theme.text,
      fontWeight: '600',
    },
    themeRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 5,
      marginBottom: 15,
    },
    mainRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 5,
      marginBottom: 20,
      gap: 15,
    },
    languageSection: {
      flex: 1,
    },
    soundToggleSection: {
      alignItems: 'flex-end',
    },
    toggleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    toggleIconCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      backgroundColor: theme.inputBackground,
      justifyContent: 'center',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.inputBorder,
    },
    settingRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginBottom: 6,
    },
    togglesSection: {
      flexDirection: 'column',
      alignItems: 'flex-end',
      gap: 15,
    },
    languageRow: {
      // marginBottom: 20,
      paddingHorizontal: 5,
    },
    togglesRow: {
      flexDirection: 'column',
      alignItems: 'flex-end',
      paddingHorizontal: 5,
      marginBottom: 20,
      gap: 15,
    },
    toggleGroup: {
      alignItems: 'flex-end',
      width: '100%',
    },
    inputContainer: {
      flex: 1,
      marginRight: 15,
    },
    selectionText: {
      color: theme.text,
      fontSize: 14,
    },
    searchIconContainer: {
      marginRight: 8,
    },
    searchInput: {
      color: theme.text,
      fontSize: 14,
    },
    dropdown: {
      backgroundColor: theme.inputBackground,
      borderColor: theme.inputBorder,
      borderWidth: 0.5,
      borderRadius: 10,
    },
    modeSwitchContainer: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    tourRestart: {
      padding: 10,
      backgroundColor: theme.secondary,
      margin: 5,
      borderRadius: 5,
      alignItems: 'center',
    },
    toggleContainer: {
      width: 146,
      height: 40,
      borderRadius: 25,
      padding: 5,
      justifyContent: 'center',
      backgroundColor: theme.inputBackground
    },
    toggleKnob: {
      position: 'absolute',
      width: 30,
      height: 30,
      borderRadius: 20,
      backgroundColor: theme.background,
      top: 5,
      left: 0,
      zIndex: 2,
      justifyContent: 'center',
      alignItems: 'center',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.2,
      shadowRadius: 2,
      elevation: 2,
    },
    linksContainer: {
      flexDirection: 'column',
      marginBottom: 10
    },
    linkButton: {
      padding: 8,
      borderWidth: 1,
      borderColor: theme.primary,
      borderRadius: 8,
      backgroundColor: 'transparent',
      margin: 5,
      alignItems: 'center',
    },
    linkText: {
      color: theme.primary,
      fontSize: 14,
      textAlign: 'center',
      fontWeight: '500',
    },
  });
}