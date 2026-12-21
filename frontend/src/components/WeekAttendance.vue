<template>
	<!-- Otoexpert: strip absensi Senin-Minggu + rekap masa gaji (plan-hrms-mobile-ui.md) -->
	<div class="w-full bg-white rounded-[22px] px-4 pt-2 pb-4">
		<div class="flex items-center justify-between">
			<h2 class="text-[17px] font-extrabold tracking-tight text-[#101828] m-0">{{ __("This week's attendance") }}</h2>
			<router-link :to="{ name: 'AttendanceRequestFormView' }" class="h-11 flex items-center text-[14px] font-bold text-[#0047BA]">
				{{ __("Attendance correction") }}
			</router-link>
		</div>

		<div class="grid grid-cols-7 gap-0.5 mt-1 text-center">
			<div v-for="day in week" :key="day.date" class="flex flex-col items-center gap-[5px]">
				<span class="text-[12px] text-[#566275]">{{ dayjs(day.date).format("dd") }}</span>
				<span
					class="w-[38px] h-[38px] rounded-full flex items-center justify-center text-[15px] font-bold"
					:style="circleStyle(day)"
				>
					{{ dayjs(day.date).format("D") }}
				</span>
				<span class="text-[12px] font-bold min-h-[16px]" :style="{ color: noteColor(day) }">
					{{ noteText(day) }}
				</span>
			</div>
		</div>

		<div v-if="recap" class="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-[#566275]">
			<span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-green-500"></span>{{ __("{0} present", [recap.present]) }}</span>
			<span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-yellow-500"></span>{{ __("{0} late", [recap.late]) }}</span>
			<span class="flex items-center gap-1"><span class="h-2 w-2 rounded-full bg-red-500"></span>{{ __("{0} absent", [recap.absent]) }}</span>
			<span class="text-gray-400">· {{ __("this period") }}</span>
		</div>
	</div>
</template>

<script setup>
import { computed, inject } from "vue"
import { homeSummary } from "@/data/homeSummary"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const week = computed(() => homeSummary.data?.week || [])
const recap = computed(() => homeSummary.data?.recap)

function circleStyle(day) {
	if (day.is_today) return { background: "#0047BA", color: "#FFFFFF" }
	if (day.status === "holiday") return { background: "#E9EDF3", color: "#566275" }
	return { background: "transparent", color: "#101828" }
}

const NOTE_COLORS = {
	present: "#16794F",
	late: "#B45500",
	absent: "#B3141C",
	leave: "#0047BA",
	holiday: "#566275",
	upcoming: "#9AA4B2",
}

function noteColor(day) {
	if (day.is_today) return "#8A5200"
	return NOTE_COLORS[day.status] || NOTE_COLORS.upcoming
}

const NOTE_LABELS = {
	absent: () => __("Absent"),
	leave: () => __("Leave"),
	holiday: () => __("Off"),
	upcoming: () => "–",
}

function noteText(day) {
	if (day.is_today && !day.time) return __("Today")
	if (day.time) return day.time
	return (NOTE_LABELS[day.status] || NOTE_LABELS.upcoming)()
}
</script>
