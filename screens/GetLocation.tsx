import React from 'react';
import {
    StyleSheet,
    Text,
    View,
    TextInput,
    ScrollView,
    Image,
    FlatList,
    TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback } from 'react';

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
    history: string;
}

const GetLocation = ({ navigation }: any) => {
    const [historyData, setHistoryData] = useState<Restaurant[]>([]);
    const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    // Lấy user ID từ AsyncStorage
    useEffect(() => {
        const getCurrentUser = async () => {
            try {
                const userId = await AsyncStorage.getItem('userId');
                setCurrentUserId(userId);
            } catch (error) {
            }
        };
        getCurrentUser();
    }, []);

    // Fetch history khi có userId
    useEffect(() => {
        if (currentUserId) {
            const fetchHistory = async () => {
                try {
                    const key = `locationHistory_${currentUserId}`;

                    const stored = await AsyncStorage.getItem(key);

                    const parsed = stored ? JSON.parse(stored) : [];

                    setHistoryData(parsed);
                } catch (err) {
                    console.error('❌ GetLocation - Lỗi khi load lịch sử:', err);
                    setHistoryData([]);
                }
            };
            fetchHistory();
        } else {
            console.log('⚠️ GetLocation - Chưa có userId, không fetch history');
        }
    }, [currentUserId]);

    // UseFocusEffect để refresh khi quay lại screen
    useFocusEffect(
        useCallback(() => {
            if (currentUserId) {
                const fetchHistory = async () => {
                    try {
                        const key = `locationHistory_${currentUserId}`;

                        const stored = await AsyncStorage.getItem(key);

                        const parsed = stored ? JSON.parse(stored) : [];

                        setHistoryData(parsed);
                    } catch (err) {
                        console.error('❌ GetLocation - Focus Effect - Lỗi khi load lịch sử:', err);
                        setHistoryData([]);
                    }
                };
                fetchHistory();
            }
        }, [currentUserId])
    );

    const groupByHistory = (data: Restaurant[]) => {
        const grouped: { [key: string]: Restaurant[] } = {};
        data.forEach((item) => {
            if (!grouped[item.history]) grouped[item.history] = [];
            grouped[item.history].push(item);
        });

        const sortedDates = Object.keys(grouped).sort((a, b) => {
            return new Date(b).getTime() - new Date(a).getTime();
        });


        return { grouped, sortedDates };
    };

    const filteredHistory = historyData.filter((r) =>
        r.name.toLowerCase().includes(searchQuery.toLowerCase())
    );


    const { grouped, sortedDates } = groupByHistory(filteredHistory);

    return (
        <ScrollView style={styles.container}>
            <View style={styles.locationSearch}>
                <View>
                    <Text style={styles.locationTitle}>Lịch sử yêu cầu vị trí</Text>
                </View>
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

            <View style={styles.content}>
                {sortedDates.length === 0 ? (
                    <View style={{ padding: 20, alignItems: 'center' }}>
                        <Text style={{ fontSize: 16, color: '#666' }}>
                            {currentUserId ? 'Không có lịch sử location' : 'Đang tải...'}
                        </Text>
                    </View>
                ) : (
                    sortedDates.map((date) => (
                        <View key={date}>
                            <Text style={styles.sectionTitle}>🗒️ {date}</Text>
                            {grouped[date].map((item) => (
                                <TouchableOpacity
                                    key={item._id}
                                    style={styles.restaurantCard}
                                    onPress={() => navigation.navigate('Details', { restaurant: item })}
                                >
                                    <Image source={{ uri: item.image }} style={styles.restaurantImage} />
                                    <View style={styles.restaurantInfo}>
                                        <Text style={styles.restaurantName}>{item.name}</Text>
                                        <Text style={styles.restaurantDetail}>{item.address}</Text>
                                        <Text style={styles.restaurantDetail}>{item.open}</Text>
                                        <Text style={styles.restaurantDetail}>
                                            ⭐ {item.rating} · 📍{item.reviewCount}
                                        </Text>
                                    </View>
                                </TouchableOpacity>
                            ))}
                        </View>
                    ))
                )}
            </View>
        </ScrollView>
    );
};

export default GetLocation;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },
    locationSearch: {
        flex: 1,
        width: "100%",
        height: 180,
        backgroundColor: "#3971b8",
        borderRadius: 0,
        borderBottomLeftRadius: 40,
        borderBottomRightRadius: 40,
        padding: 20,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 10,
        position: "absolute",
        top: 0,
        justifyContent: "center",
        borderLeftWidth: 5,
        borderRightWidth: 5,
        borderBottomWidth: 5,
        borderColor: "#c8d69b",
    },
    content: {
        marginTop: 170,
        paddingHorizontal: 20,
    },
    locationTitle: {
        color: '#3971b8',
        fontWeight: '500',
        fontSize: 20,
        padding: 10,
        backgroundColor: '#f8eba8',
        textAlign: 'center',
        borderRadius: 8,
    },
    locationText: {
        color: '#fff',
        fontWeight: '500',
        fontSize: 14,
        paddingLeft: 5,
        paddingRight: 5,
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
        marginTop: 16,
    },
    customIconButton: {
        marginLeft: 12,
        backgroundColor: '#f8eba8',
        padding: 10,
        borderRadius: 12,
    },

    sectionTitle: {
        fontWeight: 'bold',
        fontSize: 14,
        marginTop: 20,
        marginBottom: 8,
        color: "#3971b8"
    },

    restaurantCard: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        marginVertical: 4,
        borderRadius: 12,
        elevation: 2,
        padding: 8,
        alignItems: 'center',
    },
    restaurantImage: {
        width: 80,
        height: 80,
        borderRadius: 10,
    },
    restaurantInfo: {
        marginLeft: 12,
        flex: 1,
    },
    restaurantName: {
        fontWeight: 'bold',
        fontSize: 16,
    },
    restaurantDetail: {
        fontSize: 13,
        color: '#666',
        marginTop: 4,
    },
});
// #c8d69b Tea Green
// #a8b874
// #f6e6a5 Vanilla
// #f8eba8
// #3971b8 Celtic Blue
// #fbfcee Ivory
// #343b1b Drab Dark Brown