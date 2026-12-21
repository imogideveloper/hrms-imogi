<template>
	<div class="w-full">
		<!-- Kartu absen: jam live, latar mengikuti waktu (lihat SkyBackdrop.vue) -->
		<div
			class="rounded-[28px] p-5 pb-4 text-white relative overflow-hidden transition-[background] duration-1000"
			:style="{ background: skyBackground[skyPhase] }"
		>
			<SkyBackdrop :phase="skyPhase" />
			<div class="relative">
				<div class="text-[13px] text-white/80 font-medium">
					{{ __("{0}, {1}", [greeting, employee?.data?.first_name]) }}
					<span v-if="summary?.branch"> · {{ summary.branch }}</span>
				</div>
				<div class="text-[48px] leading-[52px] font-extrabold tabular-nums tracking-tight mt-2">
					{{ dayjs(now).format("HH.mm") }}
				</div>
				<div class="text-[14px] font-semibold mt-1">
					{{ dayjs(now).format("dddd, D MMMM YYYY") }}
				</div>
			</div>

			<div class="relative grid grid-cols-2 gap-2 mt-4">
				<div class="rounded-2xl bg-black/20 px-3 py-2.5">
					<div class="text-[13px] text-white/80">{{ __("In") }}</div>
					<div class="flex items-center gap-1.5 mt-0.5">
						<span class="text-[20px] font-extrabold">{{ formatHour(summary?.first_in) }}</span>
						<span
							v-if="summary?.first_in && summary?.is_late"
							class="text-[12px] font-bold rounded-full px-2 py-0.5 bg-white text-[#B3141C]"
						>
							{{ __("Late") }}
						</span>
					</div>
				</div>
				<div class="rounded-2xl bg-black/20 px-3 py-2.5">
					<div class="text-[13px] text-white/80">{{ rightLabel }}</div>
					<div class="text-[20px] font-extrabold mt-0.5">{{ rightValue }}</div>
				</div>
			</div>

			<!-- Tombol check in/out, atau status sudah selesai, menyatu di dalam kartu -->
			<div
				v-if="settings.data?.allow_employee_checkin_from_mobile_app && attendanceDone"
				class="relative h-14 mt-4 rounded-[18px] bg-black/25 flex items-center justify-center gap-2 text-[16px] font-bold"
			>
				<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
					<path d="M5 12.5l4.5 4.5L19 7.5" />
				</svg>
				{{ __("Already checked out") }}
			</div>
			<button
				v-else-if="settings.data?.allow_employee_checkin_from_mobile_app"
				id="open-checkin-modal"
				type="button"
				class="relative w-full h-14 mt-4 rounded-[18px] bg-white font-extrabold text-[17px] active:scale-[0.97] transition-transform disabled:opacity-60"
				:style="{ color: skyDeep[skyPhase] }"
				:disabled="checkins.list.loading"
				@click="handleEmployeeCheckin"
			>
				{{ nextAction.label }}
			</button>

			<div v-else class="relative mt-4 text-center text-[14px] font-semibold">
				{{ dayjs(now).format("ddd, D MMMM, YYYY") }}
			</div>
		</div>
	</div>

	<ion-modal
		v-if="settings.data?.allow_employee_checkin_from_mobile_app"
		trigger="open-checkin-modal"
		:initial-breakpoint="1"
		:breakpoints="[0, 1]"
		@will-dismiss="sheetStage = 'asking'"
	>
		<div class="w-full px-5 pt-1 pb-7 box-border">
			<div class="w-10 h-[5px] rounded-full bg-gray-300 mx-auto mb-6" />

			<!-- Tahap 1: konfirmasi -->
			<template v-if="sheetStage === 'asking'">
				<h2 class="text-[22px] leading-[28px] font-extrabold tracking-tight">
					{{ __("{0} now?", [nextAction.label]) }}
				</h2>
				<p class="text-[15px] leading-[22px] text-gray-500 mt-1.5 mb-5">
					{{
						nextAction.action === "IN"
							? __("Your check-in time will be recorded as {0}.", [dayjs(checkinTimestamp).format("HH.mm")])
							: __("Your check-out time will be recorded as {0}.", [dayjs(checkinTimestamp).format("HH.mm")])
					}}
				</p>

				<div
					v-if="nextAction.action === 'OUT' && summary?.first_in"
					class="grid grid-cols-3 bg-gray-50 rounded-[20px] p-4 mb-5"
				>
					<div>
						<p class="text-[13px] text-gray-500 m-0">{{ __("In") }}</p>
						<p class="text-[18px] font-extrabold mt-0.5 m-0">{{ formatHour(summary.first_in) }}</p>
					</div>
					<div>
						<p class="text-[13px] text-gray-500 m-0">{{ __("Out") }}</p>
						<p class="text-[18px] font-extrabold mt-0.5 m-0">{{ dayjs(checkinTimestamp).format("HH.mm") }}</p>
					</div>
					<div>
						<p class="text-[13px] text-gray-500 m-0">{{ __("Duration") }}</p>
						<p class="text-[18px] font-extrabold mt-0.5 m-0">{{ workedDuration }}</p>
					</div>
				</div>

				<template v-if="needsLocation">
					<div
						class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium mb-2"
						:class="locationReady ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'"
					>
						<FeatherIcon :name="locationReady ? 'map-pin' : 'loader'" class="h-3.5 w-3.5" />
						<span>{{ locationStatus }}</span>
					</div>

					<!-- Otoexpert: geofence cabang (dicek ulang di server, checkin_gate.py) -->
					<div
						v-if="geofence"
						class="w-full rounded-xl px-3 py-2 text-sm text-center mb-3"
						:class="geofenceBlocked && (geofence.missing || locationReady) ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-800'"
					>
						<template v-if="geofence.missing">
							{{ __("Check-in location for branch {0} is not set yet. Contact HR.", [geofence.branch]) }}
						</template>
						<template v-else-if="!locationReady">
							{{ __("Checking your distance to {0}...", [geofence.branch]) }}
						</template>
						<template v-else-if="geofenceBlocked">
							{{ __("You are {0} m from {1}. Check-in is only allowed within {2} m.", [distanceToBranch, geofence.branch, geofence.radius]) }}
						</template>
						<template v-else>
							{{ __("You are {0} m from {1}, within the check-in area.", [distanceToBranch, geofence.branch]) }}
						</template>
					</div>

					<div class="rounded-xl border-4 border-[#0047BA]/10 translate-z-0 block overflow-hidden w-full h-[170px] mb-5">
						<iframe
							width="100%"
							height="170"
							frameborder="0"
							scrolling="no"
							marginheight="0"
							marginwidth="0"
							style="border: 0"
							:src="`https://maps.google.com/maps?q=${latitude},${longitude}&hl=en&z=15&output=embed`"
						>
						</iframe>
					</div>
				</template>

				<Button
					:loading="checkins.insert.loading"
					:disabled="geofenceBlocked"
					variant="solid"
					theme="blue"
					class="w-full !h-14 !rounded-[18px] !text-[17px] !font-extrabold"
					@click="submitLog(nextAction.action)"
				>
					{{ __("Yes, {0}", [nextAction.label.toLowerCase()]) }}
				</Button>
				<button
					type="button"
					class="w-full h-12 mt-1 bg-transparent text-[15px] font-bold"
					@click="modalController.dismiss()"
				>
					{{ __("Cancel") }}
				</button>
			</template>

			<!-- Tahap 2: berhasil -->
			<template v-else>
				<div class="flex flex-col items-center text-center">
					<div class="hx-pop w-[88px] h-[88px] rounded-full bg-[#0047BA] text-white grid place-items-center">
						<svg aria-hidden="true" width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
							<path class="hx-draw" d="M5 12.5l4.5 4.5L19 7.5" />
						</svg>
					</div>
					<h2 class="text-[22px] leading-[28px] font-extrabold tracking-tight mt-5">
						{{ __("{0} successful", [nextAction.label]) }}
					</h2>
					<p class="text-[15px] leading-[22px] text-gray-500 mt-1.5 mb-6">
						{{
							nextAction.action === "IN"
								? __("Recorded at {0}. Have a good day at work.", [dayjs(checkinTimestamp).format("HH.mm")])
								: __("Recorded at {0}. You worked {1} today.", [dayjs(checkinTimestamp).format("HH.mm"), workedDuration])
						}}
					</p>
				</div>
				<Button
					variant="solid"
					theme="blue"
					class="w-full !h-14 !rounded-[18px] !text-[17px] !font-extrabold"
					@click="modalController.dismiss()"
				>
					{{ __("Done") }}
				</Button>
			</template>
		</div>
	</ion-modal>
</template>

<script setup>
import { createListResource, toast, FeatherIcon, Button } from "frappe-ui"
import { computed, inject, ref, onMounted, onBeforeUnmount } from "vue"
import { IonModal, modalController } from "@ionic/vue"

import { formatTimestamp } from "@/utils/formatters"
import { settings } from "@/data/settings"
import { homeSummary } from "@/data/homeSummary"
import { checkinRequired } from "@/data/checkinGate"
import SkyBackdrop from "@/components/SkyBackdrop.vue"

const DOCTYPE = "Employee Checkin"

const socket = inject("$socket")
const employee = inject("$employee")
const dayjs = inject("$dayjs")
const __ = inject("$translate")
const checkinTimestamp = ref(null)
const latitude = ref(0)
const longitude = ref(0)
const locationStatus = ref("")
const locationReady = ref(false)
// Dua tahap di sheet yang sama: tanya dulu, baru tampilan berhasil - sheet-nya sendiri
// tetap satu ion-modal (breakpoint bottom-sheet bawaan Ionic), cuma isinya diganti.
const sheetStage = ref("asking")

const now = ref(new Date())
let clockInterval = null

const greeting = computed(() => {
	const hour = dayjs(now.value).hour()
	// Teks sumber English, diterjemahkan ke "Selamat pagi/siang/sore/malam" (imogi_payroll/locale/id.po)
	if (hour < 11) return __("Good morning")
	if (hour < 15) return __("Good day")
	if (hour < 18) return __("Good afternoon")
	return __("Good evening")
})

// Suasana kartu menurut jam perangkat (tanpa API): pagi 04.00-10.59, siang 11.00-14.59,
// sore 15.00-18.29, malam 18.30-03.59. `now` diperbarui tiap detik.
const skyPhase = computed(() => {
	const minutes = dayjs(now.value).hour() * 60 + dayjs(now.value).minute()
	if (minutes >= 4 * 60 && minutes < 11 * 60) return "morning"
	if (minutes >= 11 * 60 && minutes < 15 * 60) return "day"
	if (minutes >= 15 * 60 && minutes < 18 * 60 + 30) return "evening"
	return "night"
})
const skyBackground = {
	morning: "linear-gradient(160deg, #2F86D1 0%, #5BAAE6 60%, #8CCBF2 100%)",
	day: "linear-gradient(160deg, #003A99 0%, #0047BA 55%, #1E6FE0 100%)",
	evening: "linear-gradient(165deg, #7C2D12 0%, #D9541E 55%, #F59E0B 100%)",
	night: "linear-gradient(170deg, #0B1530 0%, #13204A 60%, #1E2A5A 100%)",
}
// Warna teks tombol putih di dalam kartu, senada dengan gradasinya masing-masing
const skyDeep = {
	morning: "#1A5C9E",
	day: "#0047BA",
	evening: "#9A3412",
	night: "#13204A",
}

// Ringkasan hari ini dari server (jadwal shift, jam masuk/pulang, terlambat)
const summary = computed(() => homeSummary.data)
homeSummary.reload()

const formatHour = (value) => (value ? dayjs(value).format("HH.mm") : "--.--")

const checkins = createListResource({
	doctype: DOCTYPE,
	fields: ["name", "employee", "employee_name", "log_type", "time", "device_id"],
	filters: {
		employee: employee.data.name,
	},
	orderBy: "time desc",
})
checkins.reload()

const lastLog = computed(() => {
	if (!checkins.data?.length) return {}
	return checkins.data[0]
})

const lastLogType = computed(() => {
	return lastLog?.value?.log_type === "IN" ? "check-in" : "check-out"
})

// Otoexpert: tombol ditentukan dari absen HARI INI (bukan log terakhir sepanjang masa), supaya
// lupa absen pulang kemarin tidak membuat tombol hari ini jadi "Absen pulang".
const attendanceDone = computed(() => Boolean(summary.value?.first_in && summary.value?.last_out))

const nextAction = computed(() => {
	if (summary.value) {
		return summary.value.first_in
			? { action: "OUT", label: __("Check Out") }
			: { action: "IN", label: __("Check In") }
	}
	return lastLog?.value?.log_type === "IN"
		? { action: "OUT", label: __("Check Out") }
		: { action: "IN", label: __("Check In") }
})

// Durasi kerja berjalan (sejak absen masuk sampai sekarang, atau sampai absen pulang kalau sudah)
const workedDuration = computed(() => {
	if (!summary.value?.first_in) return ""
	const start = dayjs(summary.value.first_in)
	const end = summary.value.last_out ? dayjs(summary.value.last_out) : dayjs(now.value)
	const minutes = Math.max(0, end.diff(start, "minute"))
	const h = Math.floor(minutes / 60)
	const m = minutes % 60
	if (h <= 0) return __("{0} min", [m])
	return __("{0} h {1} min", [h, m])
})

// Kotak kanan kartu: "Keluar" (kosong / jam pulang) di luar jam kerja, "Sudah bekerja" (durasi
// berjalan) selama sudah absen masuk tapi belum pulang
const rightLabel = computed(() => {
	if (!summary.value?.first_in || attendanceDone.value) return __("Out")
	return __("Already worked")
})
const rightValue = computed(() => {
	if (!summary.value?.first_in) return "--.--"
	if (attendanceDone.value) return formatHour(summary.value.last_out)
	return workedDuration.value
})

// Otoexpert: geofence cabang dari get_home_summary (null = bebas lokasi)
const geofence = computed(() => summary.value?.geofence || null)
const needsLocation = computed(() => Boolean(settings.data?.allow_geolocation_tracking || geofence.value))

// Jarak (meter) ke titik cabang, rumus haversine yang sama dengan server
const distanceToBranch = computed(() => {
	const fence = geofence.value
	if (!fence || fence.missing || !locationReady.value) return null
	const toRad = (deg) => (deg * Math.PI) / 180
	const dLat = toRad(latitude.value - fence.latitude)
	const dLng = toRad(longitude.value - fence.longitude)
	const a =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(toRad(fence.latitude)) * Math.cos(toRad(latitude.value)) * Math.sin(dLng / 2) ** 2
	return Math.round(2 * 6371000 * Math.asin(Math.sqrt(a)))
})

// Tombol konfirmasi dimatikan selama lokasi belum terbaca atau di luar radius
const geofenceBlocked = computed(() => {
	const fence = geofence.value
	if (!fence) return false
	if (fence.missing || !locationReady.value) return true
	return distanceToBranch.value > fence.radius
})

function handleLocationSuccess(position) {
	latitude.value = position.coords.latitude
	longitude.value = position.coords.longitude
	locationReady.value = true

	locationStatus.value = [
		__("Latitude: {0}°", [Number(latitude.value).toFixed(5)]),
		__("Longitude: {0}°", [Number(longitude.value).toFixed(5)]),
	].join(", ")
}

function handleLocationError(error) {
	locationReady.value = false
	locationStatus.value = __("Unable to retrieve your location")
	if (error) locationStatus.value += `: ERROR(${error.code}): ${error.message}`
}

const fetchLocation = () => {
	if (!navigator.geolocation) {
		locationStatus.value = __("Geolocation is not supported by your current browser")
	} else {
		locationStatus.value = __("Locating...")
		navigator.geolocation.getCurrentPosition(handleLocationSuccess, handleLocationError, {
			enableHighAccuracy: true,
			timeout: 15000,
			maximumAge: 0,
		})
	}
}

const handleEmployeeCheckin = () => {
	sheetStage.value = "asking"
	checkinTimestamp.value = dayjs().format("YYYY-MM-DD HH:mm:ss")

	if (needsLocation.value) {
		locationReady.value = false
		fetchLocation()
	}
}

const submitLog = (logType) => {
	const actionLabel = logType === "IN" ? __("Check-in") : __("Check-out")

	checkins.insert.submit(
		{
			employee: employee.data.name,
			log_type: logType,
			time: checkinTimestamp.value,
			latitude: latitude.value,
			longitude: longitude.value,
		},
		{
			onSuccess(data) {
				if (!data?.name) {
					toast({
						title: __("Error"),
						text: __("{0} failed!", [actionLabel]),
						icon: "alert-circle",
						position: "bottom-center",
						iconClasses: "text-red-500",
					})
					return
				}

				homeSummary.reload()
				// Otoexpert: tahap "berhasil" di sheet yang sama (bukan toast lagi) - checkmark
				// animasi, lihat <style> di bawah.
				sheetStage.value = "success"
			},
			onError(error) {
				let messages = error.messages?.length ? error.messages : [__("{0} failed!", [actionLabel])]

				for (const message of messages) {
					toast({
						title: __("Error"),
						text: message || __("{0} failed!", [actionLabel]),
						icon: "alert-circle",
						position: "bottom-center",
						iconClasses: "text-red-500",
					})
				}
			},
		}
	)
}

onMounted(() => {
	socket.emit("doctype_subscribe", DOCTYPE)
	socket.on("list_update", (data) => {
		if (data.doctype == DOCTYPE) {
			checkins.reload()
			homeSummary.reload()
		}
	})
	// Tiap detik: untuk jam live (juga tanggal/salam/suasana kartu/durasi kerja)
	clockInterval = setInterval(() => {
		now.value = new Date()
	}, 1000)
})

onBeforeUnmount(() => {
	socket.emit("doctype_unsubscribe", DOCTYPE)
	socket.off("list_update")
	clearInterval(clockInterval)
})
</script>

<style scoped>
.hx-pop {
	animation: hxPop 0.4s cubic-bezier(0.2, 1.5, 0.4, 1);
}
.hx-draw {
	stroke-dasharray: 40;
	stroke-dashoffset: 0;
	animation: hxDraw 0.5s 0.12s ease-out backwards;
}
@keyframes hxPop {
	from {
		transform: scale(0.6);
	}
}
@keyframes hxDraw {
	from {
		stroke-dashoffset: 40;
	}
}
@media (prefers-reduced-motion: reduce) {
	.hx-pop,
	.hx-draw {
		animation: none !important;
	}
}
</style>
