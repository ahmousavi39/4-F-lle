import React from 'react';
import { Text, View, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useTranslation } from '../../i18n/useTranslation';
import { useRTL } from '../../i18n/useTranslation';

export function NominativInfo() {
  const { theme } = useTheme();
  const styles = getStyles(theme);
  const t = useTranslation();
  const { dirStyle } = useRTL();
  
  return (
    <SafeAreaProvider>
      <SafeAreaView style={[styles.container, dirStyle]}>
        <Text style={styles.title}>{t.nominativTitle}</Text>
        <Text style={styles.text}>{t.nominativExplanation}</Text>
        <Text style={styles.example}>{t.examples}</Text>
        <View style={{ direction: 'ltr' }}>
          <Text style={styles.text}>{`\u2022`} <Text style={styles.bold}>Der</Text> Hund rennt. (<Text style={styles.bold}>Wer</Text> rennt? → <Text style={styles.bold}>Der Hund</Text>)</Text>
          <Text style={styles.text}>{`\u2022`} <Text style={styles.bold}>Die</Text> Frau lacht. (<Text style={styles.bold}>Wer</Text> lacht? → <Text style={styles.bold}>Die Frau</Text>)</Text>
        </View>

        <Text style={styles.example}>{t.importantVerbs}</Text>
        <View style={{ direction: 'ltr' }}>
          <Text style={styles.text}>{`\u2022`} <Text style={styles.bold}>sein</Text> → Er <Text style={styles.bold}>ist</Text> ein Lehrer.</Text>
          <Text style={styles.text}>{`\u2022`} <Text style={styles.bold}>werden</Text> → Sie <Text style={styles.bold}>wird</Text> Ärztin.</Text>
          <Text style={styles.text}>{`\u2022`} <Text style={styles.bold}>bleiben</Text> → Er <Text style={styles.bold}>bleibt</Text> mein Freund.</Text>
        </View>

        <View style={styles.table}>
          <View style={styles.rowHeader}>
            <Text style={styles.cellHeader}>{t.articleHeader}</Text>
            <Text style={styles.cellHeader}>{t.masculine}</Text>
            <Text style={styles.cellHeader}>{t.feminine}</Text>
            <Text style={styles.cellHeader}>{t.neuter}</Text>
            <Text style={styles.cellHeader}>{t.plural}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.cell}>{t.definite}</Text>
            <Text style={styles.cell}>der</Text>
            <Text style={styles.cell}>die</Text>
            <Text style={styles.cell}>das</Text>
            <Text style={styles.cell}>die</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.cell}>{t.indefinite}</Text>
            <Text style={styles.cell}>ein</Text>
            <Text style={styles.cell}>eine</Text>
            <Text style={styles.cell}>ein</Text>
            <Text style={styles.cell}>---</Text>
          </View>
        </View>

         <View style={styles.table}>
                  <View style={styles.rowHeader}>
                    <Text style={styles.cellHeader}>Nominativ</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>ich</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>du</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>er</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>sie</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>es</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>wir</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>ihr</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>sie (pl.)</Text>
                  </View>
                  <View style={styles.row}>
                    <Text style={styles.cell}>Sie (Höflichkeitsform)</Text>
                  </View>
                </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
};

function getStyles(theme) {
  return StyleSheet.create({
    container: {
      padding: 20,
      backgroundColor: theme.background,
    },
    title: {
      fontSize: 24,
      fontWeight: "bold",
      marginTop: 20,
      color: theme.text,
    },
    text: {
      fontSize: 16,
      marginTop: 5,
      color: theme.text,
    },
    bold: {
      fontWeight: "bold",
    },
    example: {
      fontSize: 18,
      fontWeight: "bold",
      marginTop: 10,
      color: theme.nominativ,
    },
    table: {
      marginTop: 20,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 10,
      overflow: "hidden",
      direction: 'ltr',
    },
    rowHeader: {
      flexDirection: "row",
      backgroundColor: theme.nominativ,
      padding: 10,
    },
    row: {
      flexDirection: "row",
      backgroundColor: theme.surface,
      padding: 10,
      borderBottomWidth: 1,
      borderColor: theme.border,
    },
    cellHeader: {
      flex: 1,
      fontWeight: "bold",
      color: theme.onPrimary,
      textAlign: "center",
    },
    cell: {
      flex: 1,
      textAlign: "center",
      color: theme.text,
    },
  });
}