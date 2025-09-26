import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, TextInput, FlatList, Linking } from 'react-native';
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

export default function MapPicker({ visible, onClose, onSelect, initialAddress }: MapPickerProps) {
	const [query, setQuery] = useState(initialAddress ?? '');
	const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
	const [selected, setSelected] = useState<SuggestionItem | null>(null);

	const debouncedQuery = useDebouncedValue(query, 350);

	useEffect(() => {
		let isCancelled = false;
		async function run() {
			if (!debouncedQuery || debouncedQuery.trim().length < 2) {
				if (!isCancelled) setSuggestions([]);
				return;
			}
			try {
				const results = await locationService.searchLocations(debouncedQuery.trim());
				if (isCancelled) return;
				const normalized: SuggestionItem[] = (results || []).map((r: any, idx: number) => ({
					id: String(r.id ?? idx),
					title: r.name ?? r.title ?? 'Unknown',
					subtitle: r.formatted_address ?? r.subtitle,
					latitude: r.latitude ?? r.lat ?? 0,
					longitude: r.longitude ?? r.lon ?? 0,
				}));
				setSuggestions(normalized.filter(s => !!s.latitude && !!s.longitude));
			} catch (e) {
				setSuggestions([]);
			}
		}
		run();
		return () => { isCancelled = true; };
	}, [debouncedQuery]);

	const handlePickSuggestion = useCallback((item: SuggestionItem) => {
		setSelected(item);
		setQuery(item.title);
	}, []);

	const handleConfirm = useCallback(() => {
		if (!selected) {
			onClose();
			return;
		}
		const address = selected.subtitle ? `${selected.title}, ${selected.subtitle}` : selected.title;
		onSelect({ address, latitude: selected.latitude, longitude: selected.longitude });
	}, [onSelect, onClose, selected]);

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

						<TouchableOpacity onPress={() => { setQuery(''); setSelected(null); }} style={styles.clearBtn}>
							<Text style={styles.clearText}>Clear</Text>
						</TouchableOpacity>
					</View>

					<FlatList
						data={suggestions}
						keyExtractor={(item) => item.id}
						renderItem={({ item }) => (
							<TouchableOpacity style={[styles.suggestionItem, selected?.id === item.id && styles.suggestionSelected]} onPress={() => handlePickSuggestion(item)}>
								<Text style={styles.suggestionTitle}>{item.title}</Text>
								{!!item.subtitle && <Text style={styles.suggestionSubtitle}>{item.subtitle}</Text>}
							</TouchableOpacity>
						)}
						style={{ maxHeight: 260, marginBottom: 8 }}
						keyboardShouldPersistTaps="handled"
					/>

					<View style={styles.footer}>
						<View style={{ flex: 1 }}>
							<Text style={styles.addressLabel}>Selected</Text>
							<Text style={styles.addressText}>
								{selected ? (selected.subtitle ? `${selected.title}, ${selected.subtitle}` : selected.title) : 'Pick a place from results'}
							</Text>
						</View>
						<TouchableOpacity
							style={[styles.confirmBtn, !selected && { opacity: 0.6 }]}
							onPress={handleConfirm}
							disabled={!selected}
						>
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
		paddingBottom: 12,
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
	clearBtn: { paddingHorizontal: 8, paddingVertical: 6, backgroundColor: '#374151', borderRadius: 8 },
	clearText: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
	suggestionItem: { paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1f2937' },
	suggestionSelected: { backgroundColor: '#0b1220' },
	suggestionTitle: { color: '#fff', fontSize: 14, fontWeight: '600' },
	suggestionSubtitle: { color: '#9ca3af', fontSize: 12, marginTop: 2 },
	footer: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingTop: 8 },
	addressLabel: { color: '#9ca3af', fontSize: 12, marginBottom: 2 },
	addressText: { color: '#fff', fontSize: 14, fontWeight: '600' },
	confirmBtn: { paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#3b82f6', borderRadius: 10 },
	confirmText: { color: '#fff', fontWeight: '700' },
});


