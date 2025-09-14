import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator, Image } from "react-native";
import * as Location from 'expo-location';

const LoadingScreen = ({ navigation }: any) => {
    const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
    const [address, setAddress] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchLocation = async () => {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                alert('Location access permission is required');
                setLoading(false);
                return;
            }

            try {
                const loc = await Location.getCurrentPositionAsync({});
                setLocation(loc.coords);

                try {
                    const [place] = await Promise.race([
                        Location.reverseGeocodeAsync(loc.coords),
                        new Promise((_, reject) =>
                            setTimeout(() => reject(new Error("Reverse geocode timeout")), 5000)
                        ),
                    ]) as Location.LocationGeocodedLocation[];

                    // if (place) {
                    //     const formatted = [place.name, place.street, place.city || place.subregion]
                    //         .filter(Boolean)
                    //         .join(', ');
                    //     setAddress(formatted);
                    // } else {
                    //     setAddress("Unable to determine address");
                    // }

                } catch (geoError) {
                    // console.warn("Reverse geocode failed:", geoError.message);
                    setAddress("Failed to reverse geocode");
                }

                setTimeout(() => {
                    navigation.replace('Main', { location: loc.coords, address });
                }, 3000);

            } catch (error) {
                console.error("Error fetching location:", error);
                setAddress("Failed to get location");
            }

            setLoading(false);
        };

        fetchLocation();
    }, []);


    return (
        <View style={styles.container}>
            <Image
                source={require('../assets/loading.png')}
                style={styles.image}
                resizeMode="cover"
            />
            <View style={styles.card}>
                <Text style={styles.title}>Please wait...</Text>
                <Text style={styles.subtitle}>
                    The system is determining your current location to display relevant places.
                </Text>
                <View style={styles.transparentBox}>
                    <Text style={styles.boxText}>
                        {address
                            ? `${address}`
                            : location
                                ? `Latitude: ${location.latitude}\nLongitude: ${location.longitude}`
                                : 'Determining location...'}
                    </Text>
                </View>
                {loading && <ActivityIndicator size="large" color="#316fb6" style={styles.loader} />}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#3971b8',
        alignItems: 'center',
        justifyContent: 'center',
    },
    card: {
        width: "100%",
        height: "43%",
        backgroundColor: "#fbfcee",
        borderRadius: 0,
        borderTopLeftRadius: 40,
        borderTopRightRadius: 40,
        padding: 35,
        alignItems: "center",
        shadowColor: "#000",
        shadowOpacity: 0.1,
        shadowRadius: 10,
        elevation: 5,
        position: "absolute",
        bottom: 0,
        justifyContent: "center",
    },
    image: {
        width: "100%",
        height: 500,
        position: "absolute",
        top: 0,
    },
    title: {
        fontSize: 18,
        fontWeight: '600',
        color: '#3971b8',
        marginBottom: 8,
    },
    subtitle: {
        textAlign: 'center',
        fontSize: 14,
        color: '#777',
        marginBottom: 16,
    },
    loader: {
        marginTop: 30,
    },
    transparentBox: {
        backgroundColor: 'rgba(200, 214, 155, 0.4)',
        padding: 16,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },

    boxText: {
        fontSize: 14,
        color: '#343b1b',
        fontWeight: '400',
        textAlign: "center"
    },
});

export default LoadingScreen;