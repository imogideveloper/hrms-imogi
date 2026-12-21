<template>
	<div class="w-full bg-white rounded-[22px] px-4" :class="upcomingHolidays?.length ? 'py-2' : ''">
		<div class="flex flex-row justify-between items-center" :class="upcomingHolidays?.length ? '' : 'py-2'">
			<h2 class="m-0 text-[17px] font-extrabold tracking-tight text-[#101828]">{{ __("Upcoming Holidays") }}</h2>
			<button
				v-if="holidays?.data?.length"
				type="button"
				id="open-holiday-list"
				class="h-11 bg-transparent text-[14px] font-bold text-[#0047BA]"
			>
				{{ __("View All") }}
			</button>
		</div>

		<div v-if="upcomingHolidays?.length" class="flex flex-col">
			<div
				class="flex flex-row items-center gap-3.5 py-3.5"
				:class="idx > 0 && 'border-t border-[#E8ECF1]'"
				v-for="(holiday, idx) in upcomingHolidays"
				:key="holiday.holiday_date"
			>
				<div class="w-12 h-[52px] shrink-0 rounded-[14px] bg-[#FDE7E8] text-[#B3141C] flex flex-col items-center justify-center">
					<span class="text-[18px] leading-[21px] font-extrabold">{{ dayjs(holiday.holiday_date).format("D") }}</span>
					<span class="text-[12px] leading-[15px] font-bold">{{ dayjs(holiday.holiday_date).format("MMM") }}</span>
				</div>
				<div class="min-w-0 flex-1">
					<p class="m-0 text-[14px] leading-[20px] font-bold text-[#101828] truncate">{{ __(holiday.description) }}</p>
					<p class="m-0 text-[13px] leading-[18px] text-[#566275] mt-0.5">{{ holiday.formatted_holiday_date }}</p>
				</div>
			</div>
		</div>

		<div v-else class="pb-3 text-[14px] text-[#566275]">{{ __("You have no upcoming holidays") }}</div>
	</div>

	<ion-modal
		ref="modal"
		v-if="holidays?.data?.length"
		trigger="open-holiday-list"
		:initial-breakpoint="1"
		:breakpoints="[0, 1]"
	>
		<div class="bg-white w-full flex flex-col items-center justify-center pb-5">
			<div class="w-full pt-8 pb-5 border-b text-center">
				<span class="text-gray-900 font-bold text-lg">{{ __("Holiday List") }}</span>
			</div>
			<div class="w-full flex flex-col items-center justify-center gap-5 p-4">
				<div
					v-for="holiday in holidays.data"
					:key="holiday.holiday_date"
					class="flex flex-row items-center justify-between w-full"
				>
					<div class="flex flex-row items-center gap-3 grow">
						<FeatherIcon name="calendar" class="h-5 w-5 text-gray-500" />
						<div class="text-base font-normal text-gray-800">
							{{ __(holiday.description) }}
						</div>
					</div>
					<div
						:class="[
							'text-base font-bold',
							holiday.is_upcoming ? 'text-gray-800' : 'text-gray-500',
						]"
					>
						{{ holiday.formatted_holiday_date }}
					</div>
				</div>
			</div>
		</div>
	</ion-modal>
</template>

<script setup>
import { inject, computed } from "vue"
import { IonModal } from "@ionic/vue"
import { FeatherIcon, createResource } from "frappe-ui"

const employee = inject("$employee")
const dayjs = inject("$dayjs")
const __ = inject("$translate")

// Otoexpert: pakai API imogi_payroll karena role Employee tidak bisa membaca Holiday List
// (hrms.api.get_holidays_for_employee -> PermissionError -> "tidak ada libur mendatang")
const holidays = createResource({
	url: "imogi_payroll.api.mobile.get_my_holidays",
	auto: true,
	transform: (data) => {
		return data.map((holiday) => {
			const holidayDate = dayjs(holiday.holiday_date)
			holiday.is_upcoming = holidayDate.isAfter(dayjs())
			holiday.formatted_holiday_date = holidayDate.format("ddd, D MMM YYYY")
			return holiday
		})
	},
})

const upcomingHolidays = computed(() => {
	const filteredHolidays = holidays.data?.filter(
		(holiday) => holiday.is_upcoming
	)

	// show only 5 upcoming holidays
	return filteredHolidays?.slice(0, 5)
})
</script>
