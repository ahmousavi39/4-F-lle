import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import { getAllKeys, getItem, putItem, removeItem, clear } from '../../app/services/AsyncStorage';
import * as backupData from '../../data.json';
import type { RootState } from '../../app/store'
import {
  useNavigation
} from '@react-navigation/native';

console.log('=== ITEM SLICE LOADED ===');
console.log('Backup data available:', !!backupData);

// Add global error handler for debugging
const originalConsoleError = console.error;
console.error = (...args) => {
    originalConsoleError('=== CAUGHT ERROR ===', ...args);
    originalConsoleError.apply(console, args);
};

interface itemObjectState {
    id: string; sentence: string; gap: string; isTried: boolean; isFalse: boolean;
}

type tabNameState = "DATIV" | "AKKUSATIV" | "NOMINATIV" | "GENITIV" | "RANDOM" | "REPEAT" | "RETRY";

interface itemState {
    item: { id: string; sentence: string; gap: string; isTried: boolean; isFalse: boolean; },
    data: { "nominativ": itemObjectState[]; "genetiv": itemObjectState[]; "dativ": itemObjectState[]; "akkusativ": itemObjectState[]; },
    // partData: itemObjectState[],
    randitemIndex: number,
    isLoading: boolean,
    isSolved: boolean,
    tabName: tabNameState,
    isReseable: boolean,
    isDisabled: boolean,
    dataName: "DATIV" | "AKKUSATIV" | "NOMINATIV" | "GENITIV",
    isQuestionNotLeft: boolean,
    questionHistories: {
        "DATIV": itemObjectState[],
        "AKKUSATIV": itemObjectState[],
        "NOMINATIV": itemObjectState[],
        "GENITIV": itemObjectState[],
        "RANDOM": itemObjectState[],
        "REPEAT": itemObjectState[],
        "RETRY": itemObjectState[]
    },
    currentQuestionIndices: {
        "DATIV": number,
        "AKKUSATIV": number,
        "NOMINATIV": number,
        "GENITIV": number,
        "RANDOM": number,
        "REPEAT": number,
        "RETRY": number
    }
}

const initialState: itemState = {
    item: { id: "", sentence: "", gap: "", isFalse: true, isTried: true },
    data: backupData,
    // partData: backupData["dativ"],
    randitemIndex: 0,
    isLoading: false,
    isSolved: false,
    tabName: "DATIV",
    isReseable: false,
    isDisabled: false,
    dataName: "DATIV",
    isQuestionNotLeft: false,
    questionHistories: {
        "DATIV": [],
        "AKKUSATIV": [],
        "NOMINATIV": [],
        "GENITIV": [],
        "RANDOM": [],
        "REPEAT": [],
        "RETRY": []
    },
    currentQuestionIndices: {
        "DATIV": -1,
        "AKKUSATIV": -1,
        "NOMINATIV": -1,
        "GENITIV": -1,
        "RANDOM": -1,
        "REPEAT": -1,
        "RETRY": -1
    }
}

export const loadData = createAsyncThunk('data/loadData', async () => {
    console.log('=== LOAD DATA FROM STORAGE START ===');
    
    if ((await getAllKeys()).includes("data")) {
        const data = await getItem('data');
        console.log('Data loaded from AsyncStorage:');
        console.log('- Data type:', typeof data);
        console.log('- Has nominativ:', Array.isArray(data?.nominativ), 'Length:', data?.nominativ?.length);
        console.log('- Has akkusativ:', Array.isArray(data?.akkusativ), 'Length:', data?.akkusativ?.length);
        console.log('- Has dativ:', Array.isArray(data?.dativ), 'Length:', data?.dativ?.length);
        console.log('- Has genetiv:', Array.isArray(data?.genetiv), 'Length:', data?.genetiv?.length);
        
        // Sample items from each category to check structure
        ['nominativ', 'akkusativ', 'dativ', 'genetiv'].forEach(category => {
            if (data?.[category] && Array.isArray(data[category]) && data[category].length > 0) {
                const sampleItem = data[category][0];
                console.log(`Sample ${category} item:`, {
                    id: sampleItem?.id,
                    isTried: sampleItem?.isTried,
                    isFalse: sampleItem?.isFalse,
                    hasValidStructure: !!(sampleItem?.id && sampleItem?.sentence && sampleItem?.gap)
                });
            }
        });
        
        // Migrate old data format to new format if needed
        const migrateData = (dataObj) => {
            if (!dataObj || typeof dataObj !== 'object') return backupData;
            
            const migratedData = { ...dataObj };
            
            // Check each category for old format and migrate
            ['nominativ', 'akkusativ', 'dativ', 'genetiv'].forEach(category => {
                if (Array.isArray(migratedData[category])) {
                    migratedData[category] = migratedData[category].map(item => {
                        if (item && typeof item === 'object') {
                            // If item has old field names, migrate them
                            if (item.question && !item.sentence) {
                                return {
                                    ...item,
                                    sentence: item.question,
                                    gap: item.answer || item.gap,
                                    // Remove old fields
                                    question: undefined,
                                    answer: undefined
                                };
                            }
                        }
                        return item;
                    });
                }
            });
            
            return migratedData;
        };
        
        const migratedData = migrateData(data);
        
        console.log('After migration:');
        console.log('- Migrated data structure valid:', !!(migratedData && typeof migratedData === 'object'));
        
        // Save the migrated data back to AsyncStorage
        await putItem("data", migratedData);
        console.log('Migrated data saved back to AsyncStorage');
        console.log('=== LOAD DATA END ===');
        
        return migratedData;
    } else {
        console.log('No existing data found, using backup data');
        await putItem("data", backupData);
        console.log('=== LOAD DATA END ===');
        return backupData;
    }
});

export const itemSlice = createSlice({
    name: 'item',
    initialState,
    reducers: {
        generateItem: (state) => {
            console.log('=== GENERATE ITEM START ===');
            console.log('Tab name:', state.tabName);
            console.log('Current Redux data structure:');
            console.log('- DATIV items:', state.data?.dativ?.length || 'undefined');
            console.log('- AKKUSATIV items:', state.data?.akkusativ?.length || 'undefined'); 
            console.log('- NOMINATIV items:', state.data?.nominativ?.length || 'undefined');
            console.log('- GENITIV items:', state.data?.genetiv?.length || 'undefined');
            
            // Reset isQuestionNotLeft to false at the beginning of generateItem
            state.isQuestionNotLeft = false;
            state.isLoading = true;
            state.isReseable = false;
            state.isDisabled = false;
            let partData;

            // Ensure data arrays exist and are arrays
            if (!state.data || typeof state.data !== 'object') {
                console.error('Data not loaded properly');
                state.item = { id: "Error", sentence: "Data not loaded", gap: "Error", isFalse: true, isTried: true };
                state.isLoading = false;
                return;
            }

            try {

            const safeFilterArray = (array, categoryName = 'unknown') => {
                console.log(`SafeFilter ${categoryName}: Input array length:`, array ? array.length : 'null/undefined');
                
                if (!Array.isArray(array)) {
                    console.log(`SafeFilter ${categoryName}: Not an array, returning empty array`);
                    return [];
                }
                
                let validCount = 0;
                let invalidCount = 0;
                
                const result = array.filter((item) => {
                    const isValid = item && 
                        typeof item === 'object' && 
                        item.id && 
                        item.sentence && 
                        item.gap &&
                        typeof item.isTried === 'boolean' &&
                        typeof item.isFalse === 'boolean';
                    
                    if (isValid) {
                        validCount++;
                    } else {
                        invalidCount++;
                        if (!item) {
                            console.log(`SafeFilter ${categoryName}: Found null/undefined item`);
                        } else {
                            console.log(`SafeFilter ${categoryName}: Invalid item:`, {
                                id: item.id,
                                hasId: !!item.id,
                                hasSentence: !!item.sentence,
                                hasGap: !!item.gap,
                                isTriedType: typeof item.isTried,
                                isFalseType: typeof item.isFalse
                            });
                        }
                    }
                    return isValid;
                });
                
                console.log(`SafeFilter ${categoryName}: Valid items: ${validCount}, Invalid items: ${invalidCount}`);
                return result;
            };

            switch (state.tabName) {
                case "DATIV":
                    partData = safeFilterArray(state.data.dativ, 'DATIV').filter((item) => item && 
                        typeof item.isTried === 'boolean' && 
                        typeof item.isFalse === 'boolean' && 
                        (item.isTried && item.isFalse || !item.isTried));
                    break;
                case "AKKUSATIV":
                    partData = safeFilterArray(state.data.akkusativ, 'AKKUSATIV').filter((item) => item && 
                        typeof item.isTried === 'boolean' && 
                        typeof item.isFalse === 'boolean' && 
                        (item.isTried && item.isFalse || !item.isTried));
                    break;
                case "NOMINATIV":
                    partData = safeFilterArray(state.data.nominativ, 'NOMINATIV').filter((item) => item && 
                        typeof item.isTried === 'boolean' && 
                        typeof item.isFalse === 'boolean' && 
                        (item.isTried && item.isFalse || !item.isTried));
                    break;
                case "GENITIV":
                    partData = safeFilterArray(state.data.genetiv, 'GENITIV').filter((item) => item && 
                        typeof item.isTried === 'boolean' && 
                        typeof item.isFalse === 'boolean' && 
                        (item.isTried && item.isFalse || !item.isTried));
                    break;
                case "RANDOM":
                    const allData = [].concat(
                        safeFilterArray(state.data.dativ, 'DATIV'), 
                        safeFilterArray(state.data.akkusativ, 'AKKUSATIV'), 
                        safeFilterArray(state.data.nominativ, 'NOMINATIV'), 
                        safeFilterArray(state.data.genetiv, 'GENITIV')
                    );
                    partData = allData.filter((item) => item && 
                        typeof item.isTried === 'boolean' && 
                        typeof item.isFalse === 'boolean' && 
                        (item.isTried && item.isFalse || !item.isTried));
                    break;
                case "REPEAT":
                    console.log('=== REPEAT FILTERING START ===');
                    console.log('REPEAT mode - current history state:', {
                        historyLength: state.questionHistories["REPEAT"].length,
                        currentIndex: state.currentQuestionIndices["REPEAT"]
                    });
                    // REPEAT: Show all questions that have been tried (both correct and incorrect)
                    partData = [];
                    
                    // Collect all tried questions from all categories
                    if (state.data?.nominativ) {
                        partData = partData.concat(state.data.nominativ.filter(item => item.isTried === true));
                    }
                    if (state.data?.akkusativ) {
                        partData = partData.concat(state.data.akkusativ.filter(item => item.isTried === true));
                    }
                    if (state.data?.dativ) {
                        partData = partData.concat(state.data.dativ.filter(item => item.isTried === true));
                    }
                    if (state.data?.genetiv) {
                        partData = partData.concat(state.data.genetiv.filter(item => item.isTried === true));
                    }
                    
                    console.log('Filtered repeat items - length:', partData.length);
                    console.log('Sample repeat items:', partData.slice(0, 3).map(item => ({ id: item.id, isTried: item.isTried, isFalse: item.isFalse })));
                    console.log('=== REPEAT FILTERING END ===');
                    break;
                case "RETRY":
                    console.log('=== RETRY FILTERING START ===');
                    console.log('RETRY mode - current history state:', {
                        historyLength: state.questionHistories["RETRY"].length,
                        currentIndex: state.currentQuestionIndices["RETRY"]
                    });
                    // RETRY: Show only questions that have been tried AND answered incorrectly
                    partData = [];
                    
                    // Collect all incorrectly answered questions from all categories
                    if (state.data?.nominativ) {
                        partData = partData.concat(state.data.nominativ.filter(item => item.isTried === true && item.isFalse === true));
                    }
                    if (state.data?.akkusativ) {
                        partData = partData.concat(state.data.akkusativ.filter(item => item.isTried === true && item.isFalse === true));
                    }
                    if (state.data?.dativ) {
                        partData = partData.concat(state.data.dativ.filter(item => item.isTried === true && item.isFalse === true));
                    }
                    if (state.data?.genetiv) {
                        partData = partData.concat(state.data.genetiv.filter(item => item.isTried === true && item.isFalse === true));
                    }
                    
                    console.log('Filtered retry items - length:', partData.length);
                    console.log('Sample retry items:', partData.slice(0, 3).map(item => ({ id: item.id, isTried: item.isTried, isFalse: item.isFalse })));
                    console.log('=== RETRY FILTERING END ===');
                    break;
                default:
                    partData = [];
                    break;
            }

            console.log('Filtered partData length:', partData.length);
            console.log('Sample partData items (first 3):');
            partData.slice(0, 3).forEach((item, index) => {
                console.log(`  Item ${index}:`, {
                    id: item?.id,
                    isTried: item?.isTried,
                    isFalse: item?.isFalse,
                    sentence: item?.sentence?.substring(0, 50) + '...'
                });
            });

            if (partData.length > 0) {
                do {
                    state.randitemIndex = Math.round(0 + Math.random() * ((partData.length - 1) - 0));
                } while (partData.length != 1 && partData[state.randitemIndex]?.id == state.item?.id && state.item != undefined);
            } else {
                state.randitemIndex = 0;
            }

            if (partData.length > 0 && state.randitemIndex < partData.length) {
                const selectedItem = partData[state.randitemIndex];
                if (selectedItem) {
                    const newItem = { ...selectedItem, gap: selectedItem.gap.toUpperCase() };
                    
                    // Add current item to category-specific history before changing to new item
                    console.log(`[${state.tabName}] Before history update:`, {
                        currentItemId: state.item.id,
                        historyLength: state.questionHistories[state.tabName].length,
                        currentIndex: state.currentQuestionIndices[state.tabName]
                    });
                    
                    if (state.item.id !== "" && state.item.id !== "Done!" && state.item.id !== "Error") {
                        const currentHistory = state.questionHistories[state.tabName];
                        const currentIndex = state.currentQuestionIndices[state.tabName];
                        
                        // If we're not at the end of history, truncate it to current position
                        if (currentIndex >= 0 && currentIndex < currentHistory.length - 1) {
                            state.questionHistories[state.tabName] = currentHistory.slice(0, currentIndex + 1);
                        }
                        
                        // Remove item if it already exists in history to avoid duplicates
                        state.questionHistories[state.tabName] = state.questionHistories[state.tabName].filter(historyItem => historyItem.id !== state.item.id);
                        // Add to end of history
                        state.questionHistories[state.tabName].push({...state.item});
                        // Keep only last 10 questions in history per category
                        if (state.questionHistories[state.tabName].length > 10) {
                            state.questionHistories[state.tabName] = state.questionHistories[state.tabName].slice(-10);
                        }
                        
                        console.log(`[${state.tabName}] Added to history - new state:`, {
                            historyLength: state.questionHistories[state.tabName].length,
                            addedItemId: state.item.id
                        });
                    }
                    
                    state.item = newItem;
                    
                    // Add the newly generated question to history as well
                    state.questionHistories[state.tabName].push({...newItem});
                    // Keep only last 10 questions in history per category
                    if (state.questionHistories[state.tabName].length > 10) {
                        state.questionHistories[state.tabName] = state.questionHistories[state.tabName].slice(-10);
                    }
                    
                    // Update the current index to point to the newly generated item (last in history)
                    state.currentQuestionIndices[state.tabName] = state.questionHistories[state.tabName].length - 1;
                    
                    console.log(`[${state.tabName}] After history update:`, {
                        newItemId: newItem.id,
                        historyLength: state.questionHistories[state.tabName].length,
                        currentIndex: state.currentQuestionIndices[state.tabName]
                    });

                    if (selectedItem.id[0] == "D") {
                        state.dataName = "DATIV"
                    } else if (selectedItem.id[0] == "A") {
                        state.dataName = "AKKUSATIV"
                    } else if (selectedItem.id[0] == "N") {
                        state.dataName = "NOMINATIV"
                    } else if (selectedItem.id[0] == "G") {
                        state.dataName = "GENITIV"
                    } else {
                        console.warn('Unknown ID prefix:', selectedItem.id[0]);
                        state.dataName = "DATIV"; // fallback
                    }
                } else {
                    state.item = { id: "Done!", sentence: "Done!", gap: "~_~", isFalse: true, isTried: true };
                    state.isQuestionNotLeft = true;
                }
            } else {
                state.item = { id: "Done!", sentence: "Done!", gap: "~_~", isFalse: true, isTried: true };
                state.isQuestionNotLeft = true;
            }
            
            console.log('Selected item:', state.item);
            console.log('DataName set to:', state.dataName);
            console.log('=== GENERATE ITEM END ===');
            state.isLoading = false;
            
            } catch (error) {
                console.error('=== ERROR IN GENERATE ITEM ===');
                console.error('Error details:', error);
                console.error('Current state:', {
                    tabName: state.tabName,
                    dataAvailable: !!state.data,
                    dataKeys: state.data ? Object.keys(state.data) : 'no data'
                });
                state.item = { id: "Error", sentence: "Filter Error", gap: "Error", isFalse: true, isTried: true };
                state.isLoading = false;
            }
        },
        switchTab: (state, action: PayloadAction<tabNameState>) => {
            console.log('=== SWITCH TAB START ===');
            console.log('Switching to tab:', action.payload);
            state.isLoading = true;
            const tabName = action.payload;
            const previousTab = state.tabName;
            state.tabName = tabName;
            
            // Clear RETRY history when entering RETRY tab (fresh start each time)
            if (tabName === "RETRY") {
                console.log('Entering RETRY tab - clearing RETRY history for fresh start');
                state.questionHistories["RETRY"] = [];
                state.currentQuestionIndices["RETRY"] = -1;
            }
            
            // Also clear RETRY history when exiting RETRY tab (cleanup)
            if (previousTab === "RETRY" && tabName !== "RETRY") {
                console.log('Exiting RETRY tab - clearing RETRY history');
                state.questionHistories["RETRY"] = [];
                state.currentQuestionIndices["RETRY"] = -1;
            }
            
            // Clean up history for specific category tabs to ensure they only contain relevant questions
            const cleanupCategoryHistory = (categoryTab: tabNameState) => {
                if (categoryTab === "RANDOM" || categoryTab === "RETRY" || categoryTab === "REPEAT") {
                    return; // These can contain mixed questions
                }
                
                const expectedPrefix = categoryTab === "DATIV" ? "D" : 
                                     categoryTab === "AKKUSATIV" ? "A" : 
                                     categoryTab === "NOMINATIV" ? "N" : 
                                     categoryTab === "GENITIV" ? "G" : "";
                
                const originalLength = state.questionHistories[categoryTab].length;
                state.questionHistories[categoryTab] = state.questionHistories[categoryTab].filter(
                    question => question.id && question.id[0] === expectedPrefix
                );
                
                const newLength = state.questionHistories[categoryTab].length;
                if (originalLength !== newLength) {
                    console.log(`[${categoryTab}] Cleaned history: ${originalLength} -> ${newLength} questions`);
                    // Adjust current index if it's now out of bounds
                    const currentIndex = state.currentQuestionIndices[categoryTab];
                    if (currentIndex >= newLength) {
                        state.currentQuestionIndices[categoryTab] = Math.max(-1, newLength - 1);
                    }
                }
            };
            
            // Clean up the history of the tab we're switching to
            cleanupCategoryHistory(tabName);
            
            // Log the current data state when switching to RETRY/REPEAT
            if (tabName === 'RETRY' || tabName === 'REPEAT') {
                console.log(`Current data before ${tabName} filtering:`, {
                    dativCount: state.data?.dativ?.length || 0,
                    akkusativCount: state.data?.akkusativ?.length || 0,
                    nominativCount: state.data?.nominativ?.length || 0,
                    genitivCount: state.data?.genetiv?.length || 0
                });
            }
            
            state.isLoading = false;
            
            // Load history question after tab switch
            itemSlice.caseReducers.loadHistoryQuestion(state);
            
            console.log('=== SWITCH TAB END ===');
        },
        setIsQuestionNotLeft: (state, action: PayloadAction<boolean>) => {
            state.isQuestionNotLeft = action.payload;
        },
        updateData: (state, action: PayloadAction<boolean>) => {
            console.log('=== UPDATE DATA START ===');
            console.log('Question solved:', action.payload);
            console.log('Current item:', state.item);
            console.log('Current dataName:', state.dataName);
            
            state.isSolved = action.payload;
            state.isReseable = !state.isSolved;
            let itemIndex;

            if (state.dataName == "DATIV") {
                itemIndex = state.data.dativ.findIndex(item => item.id == state.item.id);
                console.log('DATIV - Item index found:', itemIndex);
                if (itemIndex !== -1) {
                    console.log('Before update - DATIV item:', state.data.dativ[itemIndex]);
                    state.data.dativ[itemIndex].isTried = true;
                    state.isSolved ? state.data.dativ[itemIndex].isFalse = false : state.data.dativ[itemIndex].isFalse = true;
                    console.log('After update - DATIV item:', state.data.dativ[itemIndex]);
                }
            } else if (state.dataName == "AKKUSATIV") {
                itemIndex = state.data.akkusativ.findIndex(item => item.id == state.item.id);
                console.log('AKKUSATIV - Item index found:', itemIndex);
                if (itemIndex !== -1) {
                    console.log('Before update - AKKUSATIV item:', state.data.akkusativ[itemIndex]);
                    state.data.akkusativ[itemIndex].isTried = true;
                    state.isSolved ? state.data.akkusativ[itemIndex].isFalse = false : state.data.akkusativ[itemIndex].isFalse = true;
                    console.log('After update - AKKUSATIV item:', state.data.akkusativ[itemIndex]);
                }
            } else if (state.dataName == "NOMINATIV") {
                itemIndex = state.data.nominativ.findIndex(item => item.id == state.item.id);
                console.log('NOMINATIV - Item index found:', itemIndex);
                if (itemIndex !== -1) {
                    console.log('Before update - NOMINATIV item:', state.data.nominativ[itemIndex]);
                    state.data.nominativ[itemIndex].isTried = true;
                    state.isSolved ? state.data.nominativ[itemIndex].isFalse = false : state.data.nominativ[itemIndex].isFalse = true;
                    console.log('After update - NOMINATIV item:', state.data.nominativ[itemIndex]);
                }
            } else if (state.dataName == "GENITIV") {
                itemIndex = state.data.genetiv.findIndex(item => item.id == state.item.id);
                console.log('GENITIV - Item index found:', itemIndex);
                if (itemIndex !== -1) {
                    console.log('Before update - GENITIV item:', state.data.genetiv[itemIndex]);
                    state.data.genetiv[itemIndex].isTried = true;
                    state.isSolved ? state.data.genetiv[itemIndex].isFalse = false : state.data.genetiv[itemIndex].isFalse = true;
                    console.log('After update - GENITIV item:', state.data.genetiv[itemIndex]);
                }
            }

            const pushData = async () => {
                console.log('=== SAVING TO ASYNC STORAGE ===');
                console.log('Data being saved:', JSON.stringify(state.data, null, 2));
                await putItem('data', state.data);
                console.log('Data saved to AsyncStorage successfully');
            }

            pushData();
            console.log('=== UPDATE DATA END ===');
        },
        setIsDisabled: (state, action: PayloadAction<boolean>) => {
            state.isDisabled = action.payload
        },
        resetData: (state) => {
            console.log('=== RESET DATA START ===');
            console.log('Resetting question data while preserving user settings (language, sound)');
            state.data = backupData;
            
            // Clear all category-specific question histories and reset navigation indices
            console.log('Before reset - history state:', {
                DATIV: state.questionHistories.DATIV.length,
                AKKUSATIV: state.questionHistories.AKKUSATIV.length,
                NOMINATIV: state.questionHistories.NOMINATIV.length,
                GENITIV: state.questionHistories.GENITIV.length,
                RANDOM: state.questionHistories.RANDOM.length,
                REPEAT: state.questionHistories.REPEAT.length,
                RETRY: state.questionHistories.RETRY.length
            });
            
            state.questionHistories = {
                "DATIV": [],
                "AKKUSATIV": [],
                "NOMINATIV": [],
                "GENITIV": [],
                "RANDOM": [],
                "REPEAT": [],
                "RETRY": []
            };
            state.currentQuestionIndices = {
                "DATIV": -1,
                "AKKUSATIV": -1,
                "NOMINATIV": -1,
                "GENITIV": -1,
                "RANDOM": -1,
                "REPEAT": -1,
                "RETRY": -1
            };
            
            // Reset other relevant states
            state.item = { id: "", sentence: "", gap: "", isFalse: true, isTried: true };
            state.isQuestionNotLeft = false;
            state.isLoading = false;
            state.isSolved = false;
            state.isReseable = false;
            state.isDisabled = false;
            
            console.log('All question histories cleared');
            console.log('Data reset to backup');
            
            const removeData = async () => {
                // Only remove question data, preserve user settings
                await removeItem('data');
                // Don't clear all AsyncStorage - preserve language and sound settings
                await putItem('data', backupData);
            }

            removeData();
            console.log('=== RESET DATA END ===');
        },
        clearQuestionHistory: (state) => {
            console.log('=== CLEAR QUESTION HISTORY START ===');
            // Clear all category-specific question histories and reset navigation indices
            state.questionHistories = {
                "DATIV": [],
                "AKKUSATIV": [],
                "NOMINATIV": [],
                "GENITIV": [],
                "RANDOM": [],
                "REPEAT": [],
                "RETRY": []
            };
            state.currentQuestionIndices = {
                "DATIV": -1,
                "AKKUSATIV": -1,
                "NOMINATIV": -1,
                "GENITIV": -1,
                "RANDOM": -1,
                "REPEAT": -1,
                "RETRY": -1
            };
            console.log('All question histories cleared');
            console.log('=== CLEAR QUESTION HISTORY END ===');
        },
        clearCategoryHistory: (state, action: PayloadAction<tabNameState>) => {
            const category = action.payload;
            console.log(`=== CLEAR ${category} HISTORY START ===`);
            state.questionHistories[category] = [];
            state.currentQuestionIndices[category] = -1;
            console.log(`${category} history cleared`);
            console.log(`=== CLEAR ${category} HISTORY END ===`);
        },
        goToNextQuestion: (state) => {
            console.log('=== GO TO NEXT QUESTION START ===');
            const currentIndex = state.currentQuestionIndices[state.tabName];
            const historyLength = state.questionHistories[state.tabName].length;
            
            console.log(`[${state.tabName}] Navigation request:`, {
                currentIndex,
                historyLength,
                canGoNext: currentIndex >= 0 && currentIndex < historyLength - 1,
                currentItemId: state.item.id
            });
            
            if (currentIndex >= 0 && currentIndex < historyLength - 1) {
                // Navigate to next question in history
                state.currentQuestionIndices[state.tabName] = currentIndex + 1;
                const nextQuestion = state.questionHistories[state.tabName][currentIndex + 1];
                state.item = { ...nextQuestion, gap: nextQuestion.gap.toUpperCase() };
                
                console.log(`[${state.tabName}] Navigated to next question:`, {
                    newIndex: state.currentQuestionIndices[state.tabName],
                    questionId: nextQuestion.id
                });
                
                state.isDisabled = false;
                state.isQuestionNotLeft = false;
            } else {
                // Generate new question - generateItem will handle history management
                console.log(`[${state.tabName}] Generating new question from goToNextQuestion`);
                
                // Special handling for the first question when history is empty
                if (historyLength === 0 && currentIndex < 0) {
                    console.log(`[${state.tabName}] First question generation - will initialize history`);
                }
                
                itemSlice.caseReducers.generateItem(state);
            }
            
            console.log('=== GO TO NEXT QUESTION END ===');
        },
        goToPreviousQuestion: (state) => {
            console.log('=== GO TO PREVIOUS QUESTION START ===');
            const currentIndex = state.currentQuestionIndices[state.tabName];
            const historyLength = state.questionHistories[state.tabName].length;
            
            console.log(`[${state.tabName}] Previous navigation request:`, {
                currentIndex,
                historyLength,
                canGoPrevious: currentIndex > 0
            });
            
            if (currentIndex > 0) {
                // Navigate to previous question in history
                state.currentQuestionIndices[state.tabName] = currentIndex - 1;
                const previousQuestion = state.questionHistories[state.tabName][currentIndex - 1];
                state.item = { ...previousQuestion, gap: previousQuestion.gap.toUpperCase() };
                
                console.log(`[${state.tabName}] Navigated to previous question:`, {
                    newIndex: state.currentQuestionIndices[state.tabName],
                    questionId: previousQuestion.id
                });
                
                state.isDisabled = false;
                state.isQuestionNotLeft = false;
            }
            
            console.log('=== GO TO PREVIOUS QUESTION END ===');
        },
        loadHistoryQuestion: (state) => {
            console.log('=== LOAD HISTORY QUESTION START ===');
            const category = state.tabName;
            const historyLength = state.questionHistories[category].length;
            const currentIndex = state.currentQuestionIndices[category];
            
            console.log(`[${category}] Loading history question:`, {
                historyLength,
                currentIndex,
                hasHistory: historyLength > 0
            });
            
            if (historyLength > 0 && currentIndex >= 0 && currentIndex < historyLength) {
                const historyQuestion = state.questionHistories[category][currentIndex];
                
                // Check if the question from history still applies to current filter conditions
                const questionStillValid = (question) => {
                    // First, check if question belongs to the right category (except for RANDOM, RETRY, REPEAT)
                    const belongsToCategory = () => {
                        if (category === "RANDOM" || category === "RETRY" || category === "REPEAT") {
                            return true; // These can contain questions from any category
                        }
                        
                        // For specific categories, check ID prefix
                        const expectedPrefix = category === "DATIV" ? "D" : 
                                             category === "AKKUSATIV" ? "A" : 
                                             category === "NOMINATIV" ? "N" : 
                                             category === "GENITIV" ? "G" : "";
                        
                        return question.id && question.id[0] === expectedPrefix;
                    };
                    
                    if (!belongsToCategory()) {
                        console.log(`[${category}] Question ${question.id} doesn't belong to category anymore`);
                        return false;
                    }
                    
                    // Then check filter conditions
                    // For retry: must be tried and false
                    if (category === "RETRY") {
                        return question.isTried === true && question.isFalse === true;
                    }
                    // For repeat: must be tried
                    else if (category === "REPEAT") {
                        return question.isTried === true;
                    }
                    // For other categories: must be untried OR tried and false
                    else {
                        return (question.isTried && question.isFalse) || !question.isTried;
                    }
                };
                
                if (questionStillValid(historyQuestion)) {
                    state.item = { ...historyQuestion, gap: historyQuestion.gap.toUpperCase() };
                    
                    // Set dataName based on question ID
                    if (historyQuestion.id[0] == "D") {
                        state.dataName = "DATIV"
                    } else if (historyQuestion.id[0] == "A") {
                        state.dataName = "AKKUSATIV"
                    } else if (historyQuestion.id[0] == "N") {
                        state.dataName = "NOMINATIV"
                    } else if (historyQuestion.id[0] == "G") {
                        state.dataName = "GENITIV"
                    }
                    
                    console.log(`[${category}] Loaded valid history question:`, historyQuestion.id);
                } else {
                    console.log(`[${category}] History question no longer valid, generating new`);
                    itemSlice.caseReducers.generateItem(state);
                }
            } else {
                console.log(`[${category}] No valid history, generating new question`);
                itemSlice.caseReducers.generateItem(state);
            }
            
            console.log('=== LOAD HISTORY QUESTION END ===');
        }
    },
    extraReducers: (builder) => {
        builder.addCase(loadData.fulfilled, (state, action) => {
            const data = action.payload;
            
            // Additional validation to ensure all items have the correct structure
            const validateItem = (item) => {
                return item && 
                       typeof item === 'object' && 
                       typeof item.id === 'string' && 
                       typeof item.sentence === 'string' && 
                       typeof item.gap === 'string' && 
                       typeof item.isTried === 'boolean' && 
                       typeof item.isFalse === 'boolean';
            };
            
            // Validate that the loaded data has the expected structure
            if (data && typeof data === 'object' && 
                Array.isArray(data.nominativ) && 
                Array.isArray(data.akkusativ) && 
                Array.isArray(data.dativ) && 
                Array.isArray(data.genetiv)) {
                
                // Double-check that all items in arrays have correct structure
                const allValid = ['nominativ', 'akkusativ', 'dativ', 'genetiv'].every(category =>
                    data[category].every(validateItem)
                );
                
                if (allValid) {
                    state.data = data;
                } else {
                    console.error('Some items have invalid structure, using backup data');
                    state.data = backupData;
                }
            } else {
                console.error('Invalid data structure loaded, using backup data');
                state.data = backupData;
            }
        });
    },
});

export const { generateItem, goToPreviousQuestion, goToNextQuestion, updateData, switchTab, setIsDisabled, resetData, setIsQuestionNotLeft, clearQuestionHistory, clearCategoryHistory, loadHistoryQuestion } = itemSlice.actions;

export const selectItem = (state: RootState) => state.item.item;
export const selectIsItemLoading = (state: RootState) => state.item.isLoading;
export const selectIsSolved = (state: RootState) => state.item.isSolved;
export const selectTabName = (state: RootState) => state.item.tabName;
export const selectDataName = (state: RootState) => state.item.dataName;
export const selectIsResetable = (state: RootState) => state.item.isReseable;
export const selectIsDisabled = (state: RootState) => state.item.isDisabled;
export const selectData = (state: RootState) => state.item.data;
export const selectIsQuestionNotLeft = (state: RootState) => state.item.isQuestionNotLeft;
export const selectHasPreviousQuestion = (state: RootState) => {
    const currentIndex = state.item.currentQuestionIndices[state.item.tabName];
    const historyLength = state.item.questionHistories[state.item.tabName].length;
    
    // Special case: RETRY mode always starts with cleared history, so no previous questions initially
    const hasPrevious = currentIndex >= 0 && currentIndex > 0 && historyLength > 0;
    
    // Enhanced debug logging for RETRY mode
    const isRetryMode = state.item.tabName === "RETRY";
    console.log(`[${state.item.tabName}] selectHasPreviousQuestion:`, {
        currentIndex,
        historyLength,
        hasPrevious,
        isRetry: isRetryMode,
        isRepeat: state.item.tabName === "REPEAT",
        currentItem: state.item.item?.id,
        historyItems: state.item.questionHistories[state.item.tabName].map(q => q.id),
        note: isRetryMode ? "RETRY history is cleared on entry" : "",
        calculation: `${currentIndex} >= 0 && ${currentIndex} > 0 && ${historyLength} > 0 = ${hasPrevious}`
    });
    
    // We have previous questions if:
    // 1. We have a valid index (>= 0)
    // 2. The index is greater than 0 (meaning there are items before the current position)
    // 3. We actually have items in the history
    // Note: RETRY mode starts with empty history, so previous will be disabled initially
    return hasPrevious;
};
export const selectHasNextQuestion = (state: RootState) => {
    const currentIndex = state.item.currentQuestionIndices[state.item.tabName];
    const historyLength = state.item.questionHistories[state.item.tabName].length;
    const hasHistoryNext = currentIndex >= 0 && currentIndex < historyLength - 1 && historyLength > 0;
    
    // Check if we can generate new questions for the current category
    const canGenerateNew = () => {
        if (!state.item.data || typeof state.item.data !== 'object') return false;
        
        const safeFilterArray = (array) => {
            if (!Array.isArray(array)) return [];
            return array.filter((item) => item && 
                typeof item === 'object' && 
                item.id && 
                item.sentence && 
                item.gap &&
                typeof item.isTried === 'boolean' &&
                typeof item.isFalse === 'boolean');
        };

        let partData = [];
        switch (state.item.tabName) {
            case "DATIV":
                partData = safeFilterArray(state.item.data.dativ).filter((item) => 
                    (item.isTried && item.isFalse) || !item.isTried);
                break;
            case "AKKUSATIV":
                partData = safeFilterArray(state.item.data.akkusativ).filter((item) => 
                    (item.isTried && item.isFalse) || !item.isTried);
                break;
            case "NOMINATIV":
                partData = safeFilterArray(state.item.data.nominativ).filter((item) => 
                    (item.isTried && item.isFalse) || !item.isTried);
                break;
            case "GENITIV":
                partData = safeFilterArray(state.item.data.genetiv).filter((item) => 
                    (item.isTried && item.isFalse) || !item.isTried);
                break;
            case "RANDOM":
                const allData = [].concat(
                    safeFilterArray(state.item.data.dativ), 
                    safeFilterArray(state.item.data.akkusativ), 
                    safeFilterArray(state.item.data.nominativ), 
                    safeFilterArray(state.item.data.genetiv)
                );
                partData = allData.filter((item) => 
                    (item.isTried && item.isFalse) || !item.isTried);
                break;
            case "REPEAT":
                partData = [];
                if (state.item.data?.nominativ) {
                    partData = partData.concat(state.item.data.nominativ.filter(item => item.isTried === true));
                }
                if (state.item.data?.akkusativ) {
                    partData = partData.concat(state.item.data.akkusativ.filter(item => item.isTried === true));
                }
                if (state.item.data?.dativ) {
                    partData = partData.concat(state.item.data.dativ.filter(item => item.isTried === true));
                }
                if (state.item.data?.genetiv) {
                    partData = partData.concat(state.item.data.genetiv.filter(item => item.isTried === true));
                }
                break;
            case "RETRY":
                partData = [];
                if (state.item.data?.nominativ) {
                    partData = partData.concat(state.item.data.nominativ.filter(item => item.isTried === true && item.isFalse === true));
                }
                if (state.item.data?.akkusativ) {
                    partData = partData.concat(state.item.data.akkusativ.filter(item => item.isTried === true && item.isFalse === true));
                }
                if (state.item.data?.dativ) {
                    partData = partData.concat(state.item.data.dativ.filter(item => item.isTried === true && item.isFalse === true));
                }
                if (state.item.data?.genetiv) {
                    partData = partData.concat(state.item.data.genetiv.filter(item => item.isTried === true && item.isFalse === true));
                }
                break;
            default:
                partData = [];
                break;
        }
        
        // Remove current question from available questions if it exists
        if (state.item.item && state.item.item.id) {
            partData = partData.filter(item => item.id !== state.item.item.id);
        }
        
        return partData.length > 0;
    };
    
    const hasNext = hasHistoryNext || canGenerateNew();
    
    // Debug logging with special attention to RETRY/REPEAT modes
    console.log(`[${state.item.tabName}] selectHasNextQuestion:`, {
        currentIndex,
        historyLength,
        hasHistoryNext,
        canGenerateNew: canGenerateNew(),
        hasNext,
        isRetryOrRepeat: state.item.tabName === "RETRY" || state.item.tabName === "REPEAT"
    });
    
    return hasNext;
};
export const selectCurrentCategoryHistory = (state: RootState) => state.item.questionHistories[state.item.tabName];
export const selectCurrentCategoryHistoryIndex = (state: RootState) => state.item.currentQuestionIndices[state.item.tabName];

export default itemSlice.reducer;