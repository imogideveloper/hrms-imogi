<template>
	<!-- Otoexpert: kalender absensi dari jam absen (Employee Checkin), aturan sama dengan beranda.
	     Lihat imogi_payroll.api.mobile.get_my_attendance_month dan plan-hrms-mobile-ui.md -->
	<div class="flex flex-col gap-5 w-full">
		<div class="bg-white rounded-[22px] px-3 pt-2 pb-4">
			<div class="flex items-center justify-between mb-1">
				<button type="button" class="w-11 h-11 bg-transparent text-[#101828] grid place-items-center" :aria-label="__('Previous month')" @click="shift(-1)">
					<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
				</button>
				<span class="text-[17px] font-extrabold tracking-tight text-[#101828]">{{ month.format("MMMM YYYY") }}</span>
				<button type="button" class="w-11 h-11 bg-transparent text-[#101828] grid place-items-center" :aria-label="__('Next month')" @click="shift(1)">
					<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7" /></svg>
				</button>
			</div>

			<div class="grid grid-cols-7 gap-0.5 text-center">
				<span v-for="name in weekdayNames" :key="name" class="text-[12px] text-[#566275] pb-1">{{ name }}</span>
				<div v-for="n in leadingBlanks" :key="'b' + n" />
				<button
					v-for="day in days"
					:key="day.date"
					type="button"
					class="w-full h-[46px] rounded-[14px] flex flex-col items-center justify-center gap-1 text-[15px] font-bold"
					:style="cellStyle(day)"
					@click="selectedDate = day.date"
				>
					{{ dayjs(day.date).date() }}
					<span class="w-1.5 h-1.5 rounded-full" :style="{ background: cellDot(day) }"></span>
				</button>
			</div>

			<div v-if="selectedDay" class="mt-3.5 mx-1 bg-[#F3F5F8] rounded-2xl px-3.5 py-3 flex items-center gap-3 min-h-[44px]">
				<div class="flex-1">
					<p class="m-0 text-[15px] font-bold text-[#101828]">{{ dayjs(selectedDay.date).format("dddd, D MMMM") }}</p>
					<p class="m-0 text-[13px] leading-[18px]" :style="{ color: textStyles[selectedDay.status] || '#566275' }">{{ selectedText }}</p>
				</div>
				<router-link v-if="canFix" :to="{ name: 'AttendanceRequestFormView' }" class="box-sizing-border h-11 rounded-[14px] bg-[#DFE9FA] text-[#0047BA] text-[14px] font-bold px-4 flex items-center justify-center no-underline">
					{{ __("Correct") }}
				</router-link>
			</div>
		</div>

		<div class="bg-white rounded-[22px] py-4 px-2 grid grid-cols-4">
			<div v-for="item in recapItems" :key="item.key" class="text-center">
				<p class="m-0 text-[22px] leading-[28px] font-extrabold text-[#101828]">{{ recap?.[item.key] ?? 0 }}</p>
				<p class="m-0 text-[12px] leading-4 text-[#566275] flex items-center justify-center gap-1.5">
					<span class="w-2 h-2 rounded-full shrink-0" :style="{ background: item.color }"></span>{{ item.label }}
				</p>
			</div>
		</div>

		<div class="bg-white rounded-[22px] px-4 pt-2 pb-1">
			<div class="flex items-center justify-between">
				<h2 class="m-0 text-[17px] font-extrabold tracking-tight text-[#101828]">{{ __("History") }}</h2>
				<router-link :to="{ name: 'EmployeeCheckinListView' }" class="h-11 flex items-center text-[14px] font-bold text-[#0047BA]">
					{{ __("View All") }}
				</router-link>
			</div>
			<div
				v-for="(day, idx) in visibleHistory"
				:key="day.date"
				class="flex items-center justify-between gap-3 py-3"
				:class="idx > 0 && 'border-t border-[#E8ECF1]'"
			>
				<div>
					<p class="m-0 text-[15px] font-bold text-[#101828]">{{ dayjs(day.date).format("dddd, D MMM") }}</p>
					<p class="m-0 text-[13px] leading-[18px]" :style="{ color: textStyles[day.status] }">{{ statusLabel(day.status) }}</p>
				</div>
				<p v-if="day.time || day.out" class="m-0 text-[15px] font-bold text-[#101828] whitespace-nowrap">{{ day.time || "--.--" }} – {{ day.out || "--.--" }}</p>
			</div>
			<button
				v-if="history.length > HISTORY_LIMIT"
				type="button"
				class="w-full h-11 border-t border-[#E8ECF1] bg-transparent text-[14px] font-bold text-[#0047BA]"
				@click="showAll = !showAll"
			>
				{{ showAll ? __("Show less") : __("Show all ({0})", [history.length]) }}
			</button>
			<div v-if="!history.length" class="py-3 text-[13px] text-[#566275]">
				{{ __("No check-ins this month") }}
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, inject, ref, watch } from "vue"
import { createResource } from "frappe-ui"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const month = ref(dayjs().startOf("month"))
const selectedDate = ref(null)

const calendar = createResource({
	url: "imogi_payroll.api.mobile.get_my_attendance_month",
	makeParams: () => ({ month: month.value.format("YYYY-MM") }),
})
watch(month, () => calendar.reload(), { immediate: true })

const shift = (delta) => {
	month.value = month.value.add(delta, "month")
	selectedDate.value = null
}

const days = computed(() => calendar.data?.days || [])
const recap = computed(() => calendar.data?.recap)
// Senin di kolom pertama (sama dengan strip beranda)
const leadingBlanks = computed(() => (month.value.day() + 6) % 7)
const weekdayNames = computed(() => [1, 2, 3, 4, 5, 6, 0].map((d) => dayjs().day(d).format("dd")))

const selectedDay = computed(() => {
	const target = selectedDate.value || days.value.find((d) => d.is_today)?.date
	return days.value.find((d) => d.date === target) || null
})

const canFix = computed(() => {
	if (!selectedDay.value) return false
	return (selectedDay.value.status === "absent" || selectedDay.value.status === "late") && !dayjs(selectedDay.value.date).isAfter(dayjs(), "day")
})

const selectedText = computed(() => {
	const day = selectedDay.value
	if (!day) return ""
	if (day.status === "holiday") return __("Day off")
	if (day.status === "late") return __("Late") + (day.time ? `. ${__("Checked in")} ${day.time}` : "")
	if (day.status === "absent") return __("No check-in recorded")
	if (day.status === "leave") return __("On leave")
	if (day.status === "present") return __("On time") + (day.time ? `. ${day.time}` : "")
	return __("No record yet")
})

// Riwayat: hari yang sudah lewat (terbaru di atas), tanpa hari libur kosong
const history = computed(() =>
	days.value
		.filter((d) => ["present", "late", "absent", "leave"].includes(d.status) || d.time || d.out)
		.slice()
		.reverse()
)

// Riwayat dibatasi 7 baris supaya tombol Koreksi absen tidak terdorong jauh ke bawah
const HISTORY_LIMIT = 7
const showAll = ref(false)
watch(month, () => (showAll.value = false))
const visibleHistory = computed(() => (showAll.value ? history.value : history.value.slice(0, HISTORY_LIMIT)))

// Palet warna persis sama dengan ringkasan Absensi di desain: Hadir/Terlambat/Tidak hadir/Cuti
const COLORS = { present: "#12805C", late: "#E39A0B", absent: "#D92D20", leave: "#0047BA", holiday: "#566275", upcoming: "transparent" }

function cellStyle(day) {
	const isSelected = selectedDay.value?.date === day.date
	if (isSelected) return { background: "#0047BA", color: "#FFFFFF" }
	if (day.status === "holiday") return { background: "#EEF1F5", color: "#566275" }
	if (day.status === "upcoming") return { background: "transparent", color: "#566275" }
	return { background: "transparent", color: "#101828" }
}

function cellDot(day) {
	const isSelected = selectedDay.value?.date === day.date
	const color = COLORS[day.status] || "transparent"
	if (color === "transparent") return "transparent"
	return isSelected ? "#FFFFFF" : color
}

const textStyles = {
	present: "#12805C",
	late: "#8A5200",
	absent: "#B3141C",
	leave: "#0047BA",
	holiday: "#566275",
	upcoming: "#566275",
}
const statusLabel = (status) =>
	({
		present: __("On time"),
		late: __("Late"),
		absent: __("Absent"),
		leave: __("Leave"),
		holiday: __("Off"),
	})[status] || ""

const recapItems = [
	{ key: "present", label: __("Present"), color: "#12805C" },
	{ key: "late", label: __("Late"), color: "#E39A0B" },
	{ key: "absent", label: __("Absent"), color: "#D92D20" },
	{ key: "leave", label: __("Leave"), color: "#0047BA" },
]
</script>
