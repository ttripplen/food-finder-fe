import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, TextInput } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { StyleSheet } from 'react-native';
import { API_URL } from '@env';
import AsyncStorage from '@react-native-async-storage/async-storage';



interface Restaurant {
    _id: string;
    name: string;
    address: string;
    image?: string;
}

interface BookingPageParams {
    restaurant: Restaurant;
}

type RootStackParamList = {
    BookingPage: BookingPageParams;
    BookingHistory: undefined;
    CustomerTabs: { screen: string };
};

type BookingPageRouteProp = RouteProp<RootStackParamList, 'BookingPage'>;
type BookingPageNavigationProp = StackNavigationProp<RootStackParamList, 'BookingPage'>;

interface TimeSlot {
    time: string;
    available: boolean;
}

interface AvailableSlotsResponse {
    date: string;
    allSlots: string[];
    bookedSlots: string[];
    availableSlots: string[];
}

const BookingPage: React.FC = () => {
    const navigation = useNavigation<BookingPageNavigationProp>();
    const route = useRoute<BookingPageRouteProp>();
    const { restaurant } = route.params;
    const [userId, setUserId] = useState<string | null>(null);

    const [selectedDate, setSelectedDate] = useState<string>('');
    const [selectedTime, setSelectedTime] = useState<string>('');
    const [numberOfGuests, setNumberOfGuests] = useState<string>('2');
    const [specialRequests, setSpecialRequests] = useState<string>('');
    const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const [submitting, setSubmitting] = useState<boolean>(false);

    useEffect(() => {
        const loadUserId = async () => {
            try {
                const storedId = await AsyncStorage.getItem('userId');
                setUserId(storedId);
            } catch (error) {
                console.error('❌ Lỗi khi đọc userId từ AsyncStorage:', error);
            }
        };

        loadUserId();
    }, []);


    // Default time slots
    const DEFAULT_TIME_SLOTS = [
        '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
        '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
        '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
        '18:00', '18:30', '19:00', '19:30', '20:00', '20:30',
        '21:00', '21:30', '22:00'
    ];

    useEffect(() => {
        if (selectedDate) {
            fetchAvailableTimeSlots(selectedDate);
        }
    }, [selectedDate]);

    const fetchAvailableTimeSlots = async (date: string) => {
        setLoading(true);
        try {
            const response = await fetch(
                `${API_URL}/api/bookings/available-slots?restaurantId=${restaurant._id}&date=${date}`
            );

            if (response.ok) {
                const data: AvailableSlotsResponse = await response.json();
                const slots: TimeSlot[] = DEFAULT_TIME_SLOTS.map(time => ({
                    time,
                    available: data.availableSlots.includes(time)
                }));
                setTimeSlots(slots);
            } else {
                // Fallback to all slots available
                const slots: TimeSlot[] = DEFAULT_TIME_SLOTS.map(time => ({
                    time,
                    available: true
                }));
                setTimeSlots(slots);
            }
        } catch (error) {
            console.error('Error fetching time slots:', error);
            // Fallback to all slots available
            const slots: TimeSlot[] = DEFAULT_TIME_SLOTS.map(time => ({
                time,
                available: true
            }));
            setTimeSlots(slots);
        } finally {
            setLoading(false);
        }
    };

    const handleDateSelect = (day: DateData) => {
        const today = new Date();
        const selectedDateObj = new Date(day.dateString);

        if (selectedDateObj < today) {
            Alert.alert('Lỗi', 'Không thể đặt bàn cho ngày trong quá khứ');
            return;
        }

        setSelectedDate(day.dateString);
        setSelectedTime(''); // Reset selected time when date changes
    };

    const handleTimeSelect = (time: string) => {
        setSelectedTime(time);
    };

    const handleSubmitBooking = async () => {
        if (!selectedDate || !selectedTime || !numberOfGuests) {
            Alert.alert('Lỗi', 'Vui lòng điền đầy đủ thông tin đặt bàn');
            return;
        }

        const guests = parseInt(numberOfGuests);
        if (isNaN(guests) || guests < 1 || guests > 20) {
            Alert.alert('Lỗi', 'Số lượng khách phải từ 1 đến 20 người');
            return;
        }

        setSubmitting(true);
        try {
            const bookingData = {
                restaurantId: restaurant._id,
                customerId: userId,
                bookingDate: selectedDate,
                timeSlot: selectedTime,
                numberOfGuests: guests,
                specialRequests
            };

            const response = await fetch(`${API_URL}/api/bookings`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(bookingData)
            });

            const result = await response.json();

            if (response.ok) {
                Alert.alert(
                    'Thành công',
                    'Đặt bàn thành công! Vui lòng chờ xác nhận từ nhà hàng.',
                    [
                        {
                            text: 'Xem lịch sử',
                            onPress: () => navigation.navigate('CustomerTabs', { screen: 'Bookings' })
                        },
                        {
                            text: 'OK',
                            onPress: () => navigation.goBack()
                        }
                    ]
                );
            } else {
                Alert.alert('Lỗi', result.message || 'Có lỗi xảy ra khi đặt bàn');
            }
        } catch (error) {
            console.error('Error submitting booking:', error);
            Alert.alert('Lỗi', 'Không thể kết nối đến server');
        } finally {
            setSubmitting(false);
        }
    };

    const formatTime = (time: string) => {
        return time; // Already in HH:mm format
    };

    const getMinimumDate = () => {
        const today = new Date();
        return today.toISOString().split('T')[0];
    };

    return (
        <ScrollView style={styles.container}>
            <View style={styles.locationSearch}>
                <View>
                    <Text style={styles.locationTitle}>Đặt bàn</Text>
                </View>
                <Text style={styles.restaurantName}>{restaurant.name}</Text>
                <Text style={styles.restaurantAddress}>{restaurant.address}</Text>
            </View>

            {/* Date Selection */}
            <View style={styles.sectionTop}>
                <Text style={styles.sectionTitle}>Chọn ngày</Text>
                <Calendar
                    style={styles.calendar}
                    onDayPress={handleDateSelect}
                    markedDates={{
                        [selectedDate]: {
                            selected: true,
                            selectedColor: '#3971b8'
                        }
                    }}
                    minDate={getMinimumDate()}
                    theme={{
                        selectedDayBackgroundColor: '#3971b8',
                        selectedDayTextColor: '#fff',
                        todayTextColor: '#3971b8',
                        arrowColor: '#3971b8',
                    }}
                />
            </View>

            {/* Time Slot Selection */}
            {selectedDate && (
                <View style={styles.section} >
                    <Text style={styles.sectionTitle}>Chọn giờ</Text>
                    {loading ? (
                        <Text style={styles.loadingText}>Đang tải khung giờ...</Text>
                    ) : (
                        <View style={styles.timeSlotGrid}>
                            {timeSlots.map((slot) => (
                                <TouchableOpacity
                                    key={slot.time}
                                    style={[
                                        styles.timeSlot,
                                        !slot.available && styles.timeSlotDisabled,
                                        selectedTime === slot.time && styles.timeSlotSelected
                                    ]}
                                    onPress={() => slot.available && handleTimeSelect(slot.time)}
                                    disabled={!slot.available}
                                >
                                    <Text
                                        style={[
                                            styles.timeSlotText,
                                            !slot.available && styles.timeSlotTextDisabled,
                                            selectedTime === slot.time && styles.timeSlotTextSelected
                                        ]}
                                    >
                                        {formatTime(slot.time)}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
                    )}
                </View>
            )}

            {/* Guest Count */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Số lượng khách</Text>
                <TextInput
                    style={styles.input}
                    value={numberOfGuests}
                    onChangeText={setNumberOfGuests}
                    keyboardType="numeric"
                    placeholder="Nhập số lượng khách (1-20)"
                />
            </View>

            {/* Special Requests */}
            <View style={styles.section}>
                <Text style={styles.sectionTitle}>Yêu cầu đặc biệt (tùy chọn)</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    value={specialRequests}
                    onChangeText={setSpecialRequests}
                    placeholder="Nhập yêu cầu đặc biệt..."
                    multiline
                    numberOfLines={3}
                />
            </View>

            {/* Summary */}
            {selectedDate && selectedTime && (
                <View style={styles.summary}>
                    <Text style={styles.summaryTitle}>Thông tin đặt bàn</Text>
                    <Text style={styles.summaryText}>
                        Nhà hàng: <Text style={styles.valueText}>{restaurant.name}</Text>
                    </Text>

                    <Text style={styles.summaryText}>
                        Ngày: <Text style={styles.valueText}>{selectedDate}</Text>
                    </Text>

                    <Text style={styles.summaryText}>
                        Giờ: <Text style={styles.valueText}>{formatTime(selectedTime)}</Text>
                    </Text>

                    <Text style={styles.summaryText}>
                        Số khách: <Text style={styles.valueText}>{numberOfGuests} người</Text>
                    </Text>

                    {specialRequests && (
                        <Text style={styles.summaryText}>
                            Yêu cầu: <Text style={styles.valueText}>{specialRequests}</Text>
                        </Text>
                    )}

                </View>
            )}

            {/* Submit Button */}
            <TouchableOpacity
                style={[
                    styles.submitButton,
                    (!selectedDate || !selectedTime || !numberOfGuests || submitting) &&
                    styles.submitButtonDisabled
                ]}
                onPress={handleSubmitBooking}
                disabled={!selectedDate || !selectedTime || !numberOfGuests || submitting}
            >
                <Text style={styles.submitButtonText}>
                    {submitting ? 'Đang đặt bàn...' : 'Xác nhận đặt bàn'}
                </Text>
            </TouchableOpacity>

            <View style={styles.bottomSpacing} />
        </ScrollView>
    );
};

export default BookingPage;
const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fbfcee',
    },

    header: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#E5E5E5',
        backgroundColor: '#fbfcee',
    },

    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#1A1A1A',
        marginBottom: 8,
    },

    restaurantName: {
        fontSize: 18,
        fontWeight: '600',
        paddingTop: 20,
        color: '#fbfcee',
        marginBottom: 4,
        textAlign: 'center',
    },

    restaurantAddress: {
        fontSize: 14,
        lineHeight: 20,
        color: '#fbfcee',
        textAlign: 'center',
    },

    section: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
    },

    sectionTop: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#F0F0F0',
        marginTop: 180,
    },

    sectionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#3971b8',
        marginBottom: 12,
    },

    calendar: {
        borderRadius: 8,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.1,
        shadowRadius: 2,
    },

    timeSlotGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 8,
    },

    timeSlot: {
        width: '22%',
        paddingVertical: 12,
        paddingHorizontal: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#3971b8',
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
    },

    timeSlotSelected: {
        backgroundColor: '#f8eba8',
        borderColor: '#3971b8'
    },

    timeSlotDisabled: {
        backgroundColor: '#F5F5F5',
        borderColor: '#E5E5E5',
    },

    timeSlotText: {
        fontSize: 14,
        fontWeight: '500',
        color: '#3971b8',
    },

    timeSlotTextSelected: {
        color: '#3971b8',
        fontWeight: '600',
    },

    timeSlotTextDisabled: {
        color: '#999999',
    },

    loadingText: {
        fontSize: 14,
        color: '#666666',
        textAlign: 'center',
        paddingVertical: 20,
        fontStyle: 'italic',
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
    input: {
        borderWidth: 1,
        borderColor: '#3971b8',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 12,
        fontSize: 16,
        backgroundColor: '#fff',
        color: '#343b1b',
    },

    textArea: {
        height: 80,
        textAlignVertical: 'top',
    },

    summary: {
        margin: 20,
        padding: 16,
        backgroundColor: '#f8eba8',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#3971b8',
    },

    summaryTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#3971b8',
        marginBottom: 12,
    },
    valueText: {
        color: '#3971b8',
        fontSize: 16,
        fontWeight: '600',
    },
    summaryText: {
        fontSize: 16,
        color: '#343b1b',
        fontWeight: '600',
        lineHeight: 20,
        marginBottom: 4,
    },

    submitButton: {
        backgroundColor: '#3971b8',
        marginHorizontal: 20,
        paddingVertical: 16,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 2,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
    },

    submitButtonDisabled: {
        backgroundColor: '#CCCCCC',
        elevation: 0,
        shadowOpacity: 0,
    },

    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },

    bottomSpacing: {
        height: 20,
    },
});