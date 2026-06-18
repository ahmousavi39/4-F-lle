import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { getAllKeys, getItem, putItem, removeItem } from '../../app/services/AsyncStorage';
import type { RootState } from '../../app/store'
import { SUPPORTED_LOCALES, Locale } from '../../app/i18n/translations';


interface settingsState {
    language: {key: string}
    soundEnabled: boolean
}

const initialState: settingsState = {
    language: {key: "en"},
    soundEnabled: true
}

/** Detects the device locale and maps it to a supported UI language code. */
const detectDeviceLanguage = (): Locale => {
    try {
        const locale = Intl.DateTimeFormat().resolvedOptions().locale;
        const code = locale.split('-')[0].toLowerCase() as Locale;
        return SUPPORTED_LOCALES.includes(code) ? code : 'en';
    } catch {
        return 'en';
    }
};

export const loadLanguage = createAsyncThunk('language/loadLanguage', async () => {
    if ((await getAllKeys()).includes("language")) {
        const language = await getItem('language');
        return language;
    } else {
        const detectedKey = detectDeviceLanguage();
        await putItem("language", {key: detectedKey});
        return {key: detectedKey};
    }
});

export const loadSoundSettings = createAsyncThunk('settings/loadSoundSettings', async () => {
    if ((await getAllKeys()).includes("soundEnabled")) {
        const soundEnabled = await getItem('soundEnabled');
        return soundEnabled;
    } else {
        await putItem("soundEnabled", true);
        return true;
    }
});

export const settingsSlice = createSlice({
    name: 'settings',
    initialState,
    reducers: {
        setLanguage: (state, action: PayloadAction<any>) => {
            state.language = action.payload;
            const pushData = async () => {
                await putItem('language', action.payload);
            }

            pushData();
        },
        setSoundEnabled: (state, action: PayloadAction<boolean>) => {
            state.soundEnabled = action.payload;
            const pushData = async () => {
                await putItem('soundEnabled', action.payload);
            }

            pushData();
        },
    },
    extraReducers: (builder) => {
        builder.addCase(loadLanguage.fulfilled, (state, action) => {
                state.language = action.payload;
        });
        builder.addCase(loadSoundSettings.fulfilled, (state, action) => {
                state.soundEnabled = action.payload;
        });
    },
});

export const { setLanguage, setSoundEnabled } = settingsSlice.actions;

export const selectLanguage = (state: RootState) => state.settings.language;
export const selectSoundEnabled = (state: RootState) => state.settings.soundEnabled;

export default settingsSlice.reducer;