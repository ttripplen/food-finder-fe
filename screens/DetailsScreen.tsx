import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Image,
    TouchableOpacity,
    SafeAreaView,
    ScrollView,
    Share,
    Alert,
} from 'react-native';
import { RouteProp, useNavigation } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/FontAwesome';
import { StackNavigationProp } from '@react-navigation/stack';
import { useRoute } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';

export type RootStackParamList = {
    Login: undefined;
    Register: undefined;
    Home: undefined;
    Loading: undefined;
    CustomerTabs: { screen: string };
    AdminTabs: undefined;
    Review: { restaurantId: string; restaurant: any };
    Feedback: {
        restaurantId: string;
        restaurantName: string;
        restaurantImage: string;
    };
    Edit: undefined;
    Details: { restaurant: any };
    Booking: { restaurant: any };
};

type ReviewScreenNavigationProp = StackNavigationProp<RootStackParamList, "Review">;
type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList, "Home">;
type DetailsRouteProp = RouteProp<RootStackParamList, 'Details'>;
type BookingScreenNavigationProp = StackNavigationProp<RootStackParamList, "Booking">;

const DetailsScreen: React.FC = ({ navigation }: any) => {
    const navigationReview = useNavigation<ReviewScreenNavigationProp>();
    const navigationHome = useNavigation<HomeScreenNavigationProp>();
    const navigationBooking = useNavigation<BookingScreenNavigationProp>();
    const [bookmarked, setBookmarked] = useState(false);
    const route = useRoute<DetailsRouteProp>();
    const { restaurant } = route.params as { restaurant: any };

    const toggleBookmark = async () => {
        try {
            // Get userId first
            const userId = await AsyncStorage.getItem('userId');
            if (!userId) {
                return;
            }

            // Use user-specific key
            const key = `savedPlaces_${userId}`;
            const saved = await AsyncStorage.getItem(key);
            let savedPlaces = saved ? JSON.parse(saved) : [];

            const exists = savedPlaces.some((r: any) => r._id === restaurant._id);

            if (exists) {
                savedPlaces = savedPlaces.filter((r: any) => r._id !== restaurant._id);
                await AsyncStorage.setItem(key, JSON.stringify(savedPlaces));
                setBookmarked(false);
            } else {
                savedPlaces.push(restaurant);
                await AsyncStorage.setItem(key, JSON.stringify(savedPlaces));
                setBookmarked(true);
            }
        } catch (error) {
            console.error('❌ Lỗi toggle bookmark:', error);
        }
    };

    useEffect(() => {
        const checkIfBookmarked = async () => {
            try {
                // Get userId first
                const userId = await AsyncStorage.getItem('userId');
                if (!userId) {
                    return;
                }

                // Use user-specific key
                const key = `savedPlaces_${userId}`;
                const saved = await AsyncStorage.getItem(key);
                const savedPlaces = saved ? JSON.parse(saved) : [];
                const exists = savedPlaces.some((r: any) => r._id === restaurant._id);
                setBookmarked(exists);
            } catch (err) {
                console.error('❌ Lỗi kiểm tra bookmark:', err);
            }
        };

        checkIfBookmarked();
    }, []);

    const handleGetLocation = async () => {
        const address = restaurant.address;
        const timestamp = new Date();
        const formattedDate = timestamp.toLocaleDateString('en-GB');

        try {
            await Clipboard.setStringAsync(address);

            const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
            await Linking.openURL(url);

            // Get userId first
            const userId = await AsyncStorage.getItem('userId');
            if (!userId) {
                return;
            }

            const key = `locationHistory_${userId}`;
            const stored = await AsyncStorage.getItem(key);
            let history = stored ? JSON.parse(stored) : [];

            const newItem = {
                id: restaurant._id || restaurant.id,
                name: restaurant.name,
                area: restaurant.area,
                type: restaurant.type,
                status: restaurant.status,
                image: restaurant.image,
                description: restaurant.description,
                address: restaurant.address,
                latitude: restaurant.latitude,
                longitude: restaurant.longitude,
                createdDate: restaurant.createdDate,
                open: restaurant.open,
                rating: restaurant.rating,
                reviewCount: restaurant.reviewCount,
                history: formattedDate,
            };

            history.push(newItem);
            await AsyncStorage.setItem(key, JSON.stringify(history));
        } catch (err) {
            console.error('❌ Lỗi handleGetLocation:', err);
        }
    };
    const handleShare = async () => {
        try {
            const result = await Share.share({
                message: `Tôi muốn chia sẻ nhà hàng ${restaurant.name} - ${restaurant.address}`,
                title: restaurant.name,
                url: restaurant.website || '' 
            });
        } catch (error) {
            console.log('Lỗi khi chia sẻ:', error);
        }
    };
    const handleCall = (phone: any) => {
        if (phone) {
            Alert.alert(
                'Gọi điện',
                `Bạn có muốn gọi đến ${phone}?`,
                [
                    { text: 'Hủy', style: 'cancel' },
                    { text: 'Gọi', onPress: () => Linking.openURL(`tel:${phone}`) }
                ]
            );
        } else {
            Alert.alert('Thông báo', 'Không có số điện thoại');
        }
    };


    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.imageContainer}>
                {restaurant?.image && (
                    <Image source={{ uri: restaurant.image }} style={styles.image} />
                )}
                <TouchableOpacity style={styles.backButton} onPress={() => navigationHome.navigate('CustomerTabs', { screen: 'Home' })}>
                    <Icon name="chevron-left" size={14} color="#f8eba8" />
                </TouchableOpacity>
            </View>

            <View style={styles.card}>
                <TouchableOpacity style={styles.saveButton} onPress={toggleBookmark}>
                    <Icon
                        name={bookmarked ? 'bookmark' : 'bookmark-o'}
                        size={24}
                        color="#f8eba8"
                    />
                </TouchableOpacity>
                <Text style={styles.title}>{restaurant.name}</Text>
                <View style={styles.infoRow}>
                    <Icon name="map-marker" size={16} color="#777" />
                    <Text style={styles.address}>{restaurant.address}</Text>
                </View>

                <View style={styles.infoRow}>
                    <Icon name="clock-o" size={16} color="#777" />
                    <Text style={styles.infoText}>Open: {restaurant.open}</Text>
                </View>


                <View style={styles.ratingRow}>
                    {[...Array(5)].map((_, i) => (
                        <Icon
                            key={i}
                            name="star"
                            size={16}
                            color={i < restaurant.rating ? '#e6c44f' : '#ccc'}
                        />
                    ))}
                    <Text style={styles.ratingText}>{restaurant.rating}</Text>
                </View>

                <View style={styles.callShareRow}>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleCall(restaurant.phone)}
                    >
                        <Icon name="phone" size={16} color="#a8b874" />
                        <Text style={styles.actionText}>Call</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.actionButton}
                        onPress={() => handleShare()}
                    >
                        <Icon name="share-alt" size={16} color="#a8b874" />
                        <Text style={styles.actionText}>Share</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionButton}
                        onPress={() => navigation.navigate('Feedback', {
                            restaurantId: restaurant._id,
                            restaurantName: restaurant.name,
                            restaurantImage: restaurant.image,
                        })}>
                        <Icon name="pencil" size={16} color="#a8b874" />
                        <Text style={styles.actionText}>Feedback</Text>
                    </TouchableOpacity>
                </View>

                <Text style={styles.sectionTitle}>Description</Text>
                <Text style={styles.description}>
                    {restaurant.description}
                </Text>

                <View style={styles.buttonRow}>
                    <TouchableOpacity
                        style={styles.reviewButton}
                        onPress={() =>
                            navigationReview.navigate('Review', {
                                restaurantId: restaurant._id,
                                restaurant: restaurant,
                            })
                        }
                    >
                        <Text style={styles.reviewText}>Reviews</Text>
                    </TouchableOpacity>


                    <TouchableOpacity style={styles.locationButton} onPress={handleGetLocation}>
                        <Text style={styles.locationText}>Get Location</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.bookingButton}
                        onPress={() =>
                            navigationBooking.navigate('Booking', {
                                restaurant: restaurant,
                            })
                        }
                    >
                        <Text style={styles.bookingText}>Booking</Text>
                    </TouchableOpacity>
                </View>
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
    card: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        backgroundColor: '#fbfcee',
        padding: 26,
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        elevation: 5,
    },
    iconShadow: {
        shadowColor: '#000',
        shadowOffset: { width: 1, height: 1 },
        shadowOpacity: 0.4,
        shadowRadius: 2,
        elevation: 4, // Android shadow
        marginRight: 2,
    },
    backButton: {
        position: 'absolute',
        top: 40,
        left: 15,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        padding: 14,
        borderRadius: 25,
    },
    saveButton: {
        position: 'absolute',
        top: -20,
        right: 30,
        backgroundColor: '#316fb6',
        padding: 14,
        borderRadius: 25,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#3971b8'
    },
    price: {
        fontSize: 18,
        color: '#007bff',
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 6,
    },
    infoText: {
        marginLeft: 6,
        color: '#444',
        fontSize: 14,
    },
    address: {
        marginLeft: 6,
        color: '#555',
    },
    ratingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 8,
    },
    ratingText: {
        marginLeft: 8,
        fontWeight: 'bold',
        color: '#333',
        fontSize: 14,
    },
    callShareRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginTop: 16,
    },

    actionButton: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#fbfcee',
        paddingVertical: 10,
        borderRadius: 8,
        marginHorizontal: 5,
        borderWidth: 1,
        borderColor: '#a8b874',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 1,
    },

    actionText: {
        color: '#a8b874',
        fontWeight: 'bold',
        marginLeft: 6,
    },

    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        marginTop: 16,
        marginBottom: 6,
    },
    description: {
        color: '#555',
    },
    reviewText: {
        fontWeight: 'bold',
        color: '#fbfcee',
    },
    locationText: {
        fontWeight: 'bold',
        color: '#fbfcee',
    },
    bookingText: {
        color: '#3971b8',
        fontSize: 14,
        fontWeight: '600',
    },
    buttonRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10, // Nếu bạn muốn có khoảng cách giữa các nút (React Native >= 0.71)
        marginTop: 16,
    },
    reviewButton: {
        flex: 1,
        backgroundColor: '#a8b874',
        padding: 12,
        alignItems: 'center',
        borderRadius: 8,
    },
    locationButton: {
        flex: 1,
        backgroundColor: '#3971b8',
        padding: 12,
        alignItems: 'center',
        borderRadius: 8,
    },
    bookingButton: {
        flex: 1,
        backgroundColor: '#f8eba8',
        padding: 12,
        alignItems: 'center',
        borderRadius: 8,
    },
});


export default DetailsScreen;
