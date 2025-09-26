import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TextInput, FlatList, Platform, Linking } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import locationService from '../services/locationService';

interface SuggestionItem {
	id: string;
	title: string;
	subtitle?: string;
	latitude: number;
	longitude: number;
}

interface MapPickerProps {
	visible: boolean;
	onClose: () => void;
	onSelect: (params: { address: string; latitude: number; longitude: number }) => void;
	initialAddress?: string;
	initialLatitude?: number;
	initialLongitude?: number;
}

function useDebouncedValue<T>(value: T, delayMs: number): T {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timeout = setTimeout(() => setDebounced(value), delayMs);
		return () => clearTimeout(timeout);
	}, [value, delayMs]);
	return debounced;
}

export function MapPicker({ visible, onClose, onSelect, initialAddress, initialLatitude, initialLongitude }: MapPickerProps) {
	const [query, setQuery] = useState(initialAddress ?? '');
	const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
	const [selectedCoord, setSelectedCoord] = useState<{ latitude: number; longitude: number } | null>(
		initialLatitude && initialLongitude ? { latitude: initialLatitude, longitude: initialLongitude } : null
	);
	const [selectedAddress, setSelectedAddress] = useState<string | null>(initialAddress ?? null);
	const [isSearching, setIsSearching] = useState(false);
	const [searchError, setSearchError] = useState<string | null>(null);


	const debouncedQuery = useDebouncedValue(query, 350);

	useEffect(() => {
		let isCancelled = false;
		async function run() {
			if (!debouncedQuery || debouncedQuery.trim().length < 2) {
				if (!isCancelled) {
					setSuggestions([]);
					setIsSearching(false);
					setSearchError(null);
				}
				return;
			}
			
			setIsSearching(true);
			setSearchError(null);
			
			try {
				console.log('Searching for:', debouncedQuery.trim());
				const response = await locationService.searchLocations(debouncedQuery.trim(), 15);
				if (isCancelled) return;
				
				console.log('Search response:', response);
				
				// Handle the response structure: { status, results, data: { locations: [...] } }
				const locations = response?.data?.locations || [];
				console.log('Locations from response:', locations);
				
				const normalized: SuggestionItem[] = locations.map((r: any, idx: number) => ({
					id: String(r.place_id ?? idx),
					title: r.display_name?.split(',')[0] || 'Unknown', // First part of display_name
					subtitle: r.display_name || '', // Full display_name as subtitle
					latitude: parseFloat(r.lat) || 0,
					longitude: parseFloat(r.lon) || 0,
				}));
				
				const validSuggestions = normalized.filter(s => !!s.latitude && !!s.longitude);
				console.log('Valid suggestions:', validSuggestions);
				setSuggestions(validSuggestions);
			} catch (e) {
				console.log('Location search error:', e);
				if (!isCancelled) {
					setSearchError('Failed to search locations. Please try again.');
					setSuggestions([]);
				}
			} finally {
				if (!isCancelled) {
					setIsSearching(false);
				}
			}
		}
		run();
		return () => {
			isCancelled = true;
		};
	}, [debouncedQuery]);

	const handlePickSuggestion = useCallback((item: SuggestionItem) => {
		setSelectedCoord({ latitude: item.latitude, longitude: item.longitude });
		setSelectedAddress(item.subtitle ? `${item.title}, ${item.subtitle}` : item.title);
		setQuery(item.title);
	}, []);

	const handleOpenInGoogleMaps = useCallback(() => {
		if (!selectedCoord) return;
		const url = `https://www.google.com/maps/search/?api=1&query=${selectedCoord.latitude},${selectedCoord.longitude}`;
		Linking.openURL(url).catch(() => {});
	}, [selectedCoord]);



	const handleConfirm = useCallback(() => {
		if (!selectedCoord || !selectedAddress) {
			onClose();
			return;
		}
		onSelect({ address: selectedAddress, latitude: selectedCoord.latitude, longitude: selectedCoord.longitude });
	}, [onSelect, onClose, selectedCoord, selectedAddress]);

	return (
		<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
			<View style={styles.overlay}>
				<View style={styles.sheet}>
					<View style={styles.header}>
						<Text style={styles.title}>Pick Location</Text>
						<TouchableOpacity onPress={onClose} style={styles.closeBtn}>
							<Text style={styles.closeText}>Close</Text>
						</TouchableOpacity>
					</View>

					<View style={styles.searchRow}>
						<FontAwesome5 name="search" size={14} color="#9ca3af" style={{ marginRight: 8 }} />
						<TextInput
							placeholder="Search places"
							placeholderTextColor="#9ca3af"
							style={styles.searchInput}
							value={query}
							onChangeText={setQuery}
							autoCorrect={false}
							autoCapitalize="none"
						/>
						{isSearching && (
							<View style={styles.loadingIndicator}>
								<FontAwesome5 name="spinner" size={14} color="#3b82f6" />
							</View>
						)}
						<TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
							<Text style={styles.clearText}>Clear</Text>
						</TouchableOpacity>
					</View>

					{searchError && (
						<View style={styles.errorContainer}>
							<Text style={styles.errorText}>{searchError}</Text>
						</View>
					)}
					
					{suggestions.length > 0 && (
						<View style={styles.suggestionsContainer}>
							<Text style={styles.suggestionsTitle}>Search Results:</Text>
							<FlatList
								data={suggestions}
								keyExtractor={(item) => item.id}
								renderItem={({ item }) => (
									<TouchableOpacity style={styles.suggestionItem} onPress={() => handlePickSuggestion(item)}>
										<Text style={styles.suggestionTitle}>{item.title}</Text>
										{!!item.subtitle && <Text style={styles.suggestionSubtitle}>{item.subtitle}</Text>}
										<Text style={styles.coordinateText}>
											{item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
										</Text>
									</TouchableOpacity>
								)}
								style={{ maxHeight: 160 }}
								keyboardShouldPersistTaps="handled"
							/>
						</View>
					)}

					


					<View style={styles.footer}>
						<View style={{ flex: 1 }}>
							<Text style={styles.addressLabel}>Selected</Text>
							<Text style={styles.addressText}>{selectedAddress ?? 'Search for a place'}</Text>
						</View>
						{selectedCoord && (
							<TouchableOpacity style={[styles.confirmBtn, { marginRight: 8 }]} onPress={handleOpenInGoogleMaps}>
								<Text style={styles.confirmText}>Open in Google Maps</Text>
							</TouchableOpacity>
						)}
						<TouchableOpacity style={[styles.confirmBtn, !(selectedCoord && selectedAddress) && { opacity: 0.6 }]} onPress={handleConfirm} disabled={!(selectedCoord && selectedAddress)}>
							<Text style={styles.confirmText}>Use this place</Text>
						</TouchableOpacity>
					</View>
				</View>
			</View>
		</Modal>
	);
}

const styles = StyleSheet.create({
	overlay: {
		flex: 1,
		backgroundColor: 'rgba(0,0,0,0.5)',
		justifyContent: 'flex-end',
	},
	sheet: {
		backgroundColor: '#111827',
		maxHeight: '92%',
		borderTopLeftRadius: 20,
		borderTopRightRadius: 20,
		paddingBottom: Platform.OS === 'ios' ? 24 : 12,
	},
	header: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		paddingHorizontal: 16,
		paddingVertical: 12,
		borderBottomWidth: 1,
		borderBottomColor: '#1f2937',
	},
	title: { color: '#fff', fontSize: 16, fontWeight: '600' },
	closeBtn: { padding: 8, backgroundColor: '#374151', borderRadius: 8 },
	closeText: { color: '#e5e7eb', fontWeight: '600' },
	searchRow: {
		flexDirection: 'row',
		alignItems: 'center',
		backgroundColor: '#1f2937',
		margin: 12,
		paddingHorizontal: 12,
		paddingVertical: 8,
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#374151',
	},
	searchInput: { flex: 1, color: '#fff', fontSize: 14 },
	loadingIndicator: { paddingHorizontal: 8, paddingVertical: 6 },
	clearBtn: { paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#374151', borderRadius: 8 },
	clearText: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
	suggestionItem: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1f2937' },
	suggestionTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
	suggestionSubtitle: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
	coordinateText: { color: '#6b7280', fontSize: 11, marginTop: 2 },
	errorContainer: { 
		marginHorizontal: 12, 
		marginBottom: 8, 
		padding: 12, 
		backgroundColor: '#dc2626', 
		borderRadius: 8 
	},
	errorText: { color: '#fff', fontSize: 12 },
	suggestionsContainer: { marginHorizontal: 12, marginBottom: 8 },
	suggestionsTitle: { color: '#9ca3af', fontSize: 12, marginBottom: 8, fontWeight: '600' },
	manualSection: {
		marginHorizontal: 12,
		marginBottom: 12,
		padding: 16,
		backgroundColor: '#1f2937',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#374151',
	},
	sectionTitle: { color: '#fff', fontSize: 14, fontWeight: '600', marginBottom: 12 },
	coordinateRow: {
		flexDirection: 'row',
		gap: 12,
		marginBottom: 12,
	},
	coordinateInput: {
		flex: 1,
	},
	coordinateLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 4 },
	coordinateTextInput: {
		backgroundColor: '#374151',
		borderRadius: 8,
		padding: 12,
		color: '#fff',
		fontSize: 14,
		borderWidth: 1,
		borderColor: '#4b5563',
	},
	manualButton: {
		backgroundColor: '#3b82f6',
		paddingVertical: 12,
		borderRadius: 8,
		alignItems: 'center',
	},
	manualButtonText: { color: '#fff', fontWeight: '600' },
	footer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
	addressLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 2 },
	addressText: { color: '#fff', fontSize: 14, fontWeight: '600' },
	confirmBtn: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#3b82f6', borderRadius: 10 },
	confirmText: { color: '#fff', fontWeight: '700' },
	mapToggleButton: {
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'center',
		marginHorizontal: 12,
		marginBottom: 8,
		padding: 12,
		backgroundColor: '#1f2937',
		borderRadius: 12,
		borderWidth: 1,
		borderColor: '#374151',
	},
	mapToggleText: { color: '#3b82f6', fontSize: 14, fontWeight: '600', marginLeft: 8 },
	mapContainer: {
		marginHorizontal: 12,
		marginBottom: 12,
		height: 200,
		borderRadius: 12,
		overflow: 'hidden',
		borderWidth: 1,
		borderColor: '#374151',
	},
	map: { flex: 1 },
});

export default MapPicker;


