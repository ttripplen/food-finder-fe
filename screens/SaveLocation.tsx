import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
} from 'react-native';
import { FlatList, TextInput } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import Icon from 'react-native-vector-icons/FontAwesome';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

interface Restaurant {
    _id: string;
    name: string;
    area: string;
    type: 'cafe' | 'restaurant';
    status: 'visible' | 'hidden';
    image: string;
    description: string;
    address: string;
    latitude: number;
    longitude: number;
    createdDate: string;
    open: string;
    rating: number;
    reviewCount: number;
}

const SaveLocation = ({ navigation }: any) => {
    const [savedPlaces, setSavedPlaces] = useState<Restaurant[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'restaurant' | 'cafe'>('restaurant');
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    // Lấy user ID từ AsyncStorage
    useEffect(() => {
        const getCurrentUser = async () => {
            try {
                const userId = await AsyncStorage.getItem('userId');
                setCurrentUserId(userId);
            } catch (error) {
                console.error('❌ Lỗi khi lấy thông tin user:', error);
            }
        };
        getCurrentUser();
    }, []);

    // Fetch saved places khi có userId
    useEffect(() => {
        if (currentUserId) {
            const fetchSaved = async () => {
                try {
                    const key = `savedPlaces_${currentUserId}`;

                    const saved = await AsyncStorage.getItem(key);

                    if (saved) {
                        const parsedData = JSON.parse(saved);
                        setSavedPlaces(parsedData);
                    } else {
                        setSavedPlaces([]);
                    }
                } catch (error) {
                    console.error('❌ Lỗi lấy dữ liệu saved places:', error);
                    setSavedPlaces([]);
                }
            };
            fetchSaved();
        } else {
            console.log('⚠️ Chưa có userId, không fetch saved places');
        }
    }, [currentUserId]);

    // UseFocusEffect để refresh khi quay lại screen
    useFocusEffect(
        React.useCallback(() => {
            if (currentUserId) {
                const fetchSaved = async () => {
                    try {
                        const key = `savedPlaces_${currentUserId}`;

                        const saved = await AsyncStorage.getItem(key);

                        if (saved) {
                            const parsedData = JSON.parse(saved);
                            setSavedPlaces(parsedData);
                        } else {
                            setSavedPlaces([]);
                        }
                    } catch (error) {
                        console.error('❌ Focus Effect - Lỗi lấy dữ liệu:', error);
                        setSavedPlaces([]);
                    }
                };
                fetchSaved();
            }
        }, [currentUserId])
    );

    // Filter saved places
    const filteredSavedPlaces = savedPlaces.filter((r) => {
        const matchType = r.type === activeTab;
        const matchSearch = r.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchType && matchSearch;
    });


    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.imageContainer}>
                <Image
                    source={require('../assets/loading.png')}
                    style={styles.image}
                />
                <View style={styles.overlayTextContainer}>
                    <Text style={styles.overlayText}>
                        One tap to save,{"\n"}many memories to come
                    </Text>
                </View>
            </View>

            <View style={styles.searchContainer}>
                <View style={styles.searchRow}>
                    <View style={styles.searchBox}>
                        <Ionicons name="search" size={20} color="#3971b8" />
                        <TextInput
                            placeholder="Tìm kiếm"
                            style={styles.input}
                            value={searchQuery}
                            onChangeText={(text) => {
                                setSearchQuery(text);
                            }}
                        />
                    </View>
                    <TouchableOpacity style={styles.customIconButton}>
                        <Ionicons name="options-outline" size={22} color="#3971b8" />
                    </TouchableOpacity>
                </View>
            </View>

            {/* Debug info */}
            <View style={{ padding: 10, backgroundColor: '#f0f0f0', margin: 10 }}>
                <Text>🔍 Debug Info:</Text>
                <Text>👤 Current User ID: {currentUserId || 'null'}</Text>
                <Text>📊 Total Saved Places: {savedPlaces.length}</Text>
                <Text>🎯 Filtered Places: {filteredSavedPlaces.length}</Text>
                <Text>🏷️ Active Tab: {activeTab}</Text>
            </View>

            <FlatList
                style={styles.card}
                data={filteredSavedPlaces}
                keyExtractor={(item) => item._id}
                contentContainerStyle={{ paddingBottom: 70 }}
                renderItem={({ item }) => (
                    <TouchableOpacity
                        onPress={() => navigation.navigate('Details', { restaurant: item })}
                    >
                        <View style={styles.ratingSection}>
                            <Image source={{ uri: item.image }} style={styles.imageRating} />
                            <View style={styles.cardContent}>
                                <Text style={styles.category}>Saved Location</Text>
                                <View style={styles.row}>
                                    <Text style={styles.title}>{item.name}</Text>
                                </View>
                                <Text style={styles.author}>{item.area}</Text>
                                <View style={styles.row}>
                                    <View style={styles.stars}>
                                        {Array.from({ length: 5 }).map((_, i) => (
                                            <Icon
                                                key={i}
                                                name="star"
                                                size={14}
                                                color={i < item.rating ? '#f7c844' : '#ddd'}
                                                style={{ marginRight: 2 }}
                                            />
                                        ))}
                                    </View>
                                    <View style={styles.reviewBox}>
                                        <Icon name="user" size={12} color="#aaa" />
                                        <Text style={styles.reviewText}> {item.reviewCount}</Text>
                                    </View>
                                </View>
                            </View>
                        </View>
                    </TouchableOpacity>
                )}
                ListEmptyComponent={() => (
                    <View style={{ padding: 20, alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, color: '#666' }}>
                            {currentUserId ? 'Không có địa điểm đã lưu' : 'Đang tải...'}
                        </Text>
                    </View>
                )}
            />

            <View style={styles.improvedTabContainer}>
                <TouchableOpacity
                    style={[
                        styles.improvedTabButton,
                        activeTab === 'restaurant' && styles.improvedActiveTabButton,
                    ]}
                    onPress={() => {
                        setActiveTab('restaurant');
                    }}
                >
                    <Text style={[
                        styles.improvedTabText,
                        activeTab === 'restaurant' && styles.improvedActiveTabText
                    ]}>
                        Nhà hàng
                    </Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[
                        styles.improvedTabButton,
                        activeTab === 'cafe' && styles.improvedActiveTabButton,
                    ]}
                    onPress={() => {
                        setActiveTab('cafe');
                    }}
                >
                    <Text style={[
                        styles.improvedTabText,
                        activeTab === 'cafe' && styles.improvedActiveTabText
                    ]}>
                        Quán coffee
                    </Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
        position: 'relative',

    },
    imageContainer: {
        flex: 2,
    },
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    overlayTextContainer: {
        ...StyleSheet.absoluteFillObject,
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
        paddingTop: 85,
        paddingHorizontal: 20,
    },
    overlayText: {
        fontSize: 30,
        color: '#fbfcee',
        lineHeight: 38,
        fontWeight: '300',
        textShadowColor: 'rgba(0, 0, 0, 0.4)',
        textShadowOffset: { width: 1, height: 1 },
        textShadowRadius: 4,
    },
    searchContainer: {
        position: 'absolute',
        top: 200,
        left: 20,
        right: 20,
        backgroundColor: '#c8d69b',
        borderRadius: 10,
        padding: 20,
        zIndex: 10,
    },
    searchText: {
        color: 'white',
        fontSize: 16,
    },
    searchBox: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 12,
        alignItems: 'center',
        height: 50,
        width: "84%"
    },
    input: {
        flex: 1,
        color: '#3971b8',
    },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    customIconButton: {
        marginLeft: 12,
        backgroundColor: '#fbfcee',
        padding: 10,
        borderRadius: 12,
    },
    card: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: 450,
        backgroundColor: '#fbfcee',
        padding: 26,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        elevation: 5,
    },
    ratingSection: {
        marginBottom: 40,
    },
    imageRating: {
        width: '100%',
        height: 140,
        borderRadius: 10,
        paddingHorizontal: 10,
    },
    cardContent: {
        backgroundColor: '#fff',
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: 12,
        marginTop: -20,
        marginHorizontal: 10,
        zIndex: 1,
    },
    category: {
        fontSize: 12,
        color: '#aaa',
        marginBottom: 4,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontWeight: 'bold',
        fontSize: 14,
        color: '#3971b8',
        flex: 1,
        flexWrap: 'wrap',
    },
    time: {
        fontSize: 12,
        color: '#aaa',
        marginLeft: 8,
    },
    author: {
        fontSize: 12,
        color: '#777',
        marginTop: 2,
    },
    stars: {
        flexDirection: 'row',
        marginTop: 8,
    },
    reviewBox: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f0f4f8',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
        marginTop: 8,
    },
    reviewText: {
        fontSize: 11,
        color: '#666',
    },
    improvedTabContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginVertical: 16,
        marginHorizontal: 20,
        backgroundColor: '#f8f9fa',
        borderRadius: 30,
        padding: 4,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3.84,
        elevation: 5,
    },

    improvedTabButton: {
        flex: 1,
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 26,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'transparent',
    },

    improvedActiveTabButton: {
        backgroundColor: '#3971b8',
        shadowColor: '#3971b8',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 8,
    },

    improvedTabText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#666666',
    },

    improvedActiveTabText: {
        color: '#ffffff',
        fontWeight: '700',
    },

    gradientTabContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginVertical: 16,
        marginHorizontal: 20,
        backgroundColor: '#ffffff',
        borderRadius: 30,
        padding: 6,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },

    gradientTabButton: {
        flex: 1,
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },

    gradientActiveTab: {
        backgroundColor: 'linear-gradient(135deg, #3971b8 0%, #2c5aa0 100%)',
    }
});


export default SaveLocation;
