<template>
	<!-- Otoexpert: slip gaji terakhir + libur berikutnya (plan-hrms-mobile-ui.md) -->
	<div class="flex flex-col gap-3 w-full">
		<div class="bg-white rounded-[22px] py-[14px] pl-4 pr-2 flex items-center gap-2">
			<router-link
				v-if="slip"
				:to="{ name: 'SalarySlipDetailView', params: { id: slip.name } }"
				class="flex-1 min-w-0"
			>
				<span class="block text-[13px] text-[#566275]">
					{{ __("Net pay, {0} – {1}", [dayjs(slip.start_date).format("D MMM"), dayjs(slip.end_date).format("D MMM")]) }}
				</span>
				<span class="block mt-0.5 text-[22px] leading-[28px] font-extrabold text-[#101828]">
					{{ showAmount ? formatCurrency(slip.net_pay, slip.currency) : "Rp ••••••••" }}
				</span>
			</router-link>
			<div v-else class="flex-1 text-sm text-[#566275]">{{ __("No salary slips found") }}</div>
			<button
				v-if="slip"
				type="button"
				class="w-12 h-12 shrink-0 rounded-full bg-transparent text-[#566275] grid place-items-center"
				:aria-label="showAmount ? __('Hide amount') : __('Show amount')"
				@click="toggleAmount"
			>
				<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
					<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12" />
					<circle cx="12" cy="12" r="3" />
					<path v-if="!showAmount" d="M4 4l16 16" />
				</svg>
			</button>
		</div>

		<div v-if="holiday" class="bg-white rounded-[22px] px-4 flex items-center gap-3.5 py-[14px]">
			<div class="w-12 h-[52px] shrink-0 rounded-[14px] bg-[#FDE7E8] text-[#B3141C] flex flex-col items-center justify-center">
				<span class="text-[18px] leading-[21px] font-extrabold">{{ dayjs(holiday.date).format("D") }}</span>
				<span class="text-[12px] leading-[15px] font-bold">{{ dayjs(holiday.date).format("MMM") }}</span>
			</div>
			<div class="min-w-0">
				<div class="text-[14px] font-bold text-[#101828] truncate">{{ holiday.description }}</div>
				<div class="text-[13px] text-[#566275] mt-0.5">
					{{ dayjs(holiday.date).format("dddd") }},
					{{ holiday.days_left === 0 ? __("Today") : __("in {0} days", [holiday.days_left]) }}
				</div>
			</div>
		</div>
	</div>
</template>

<script setup>
import { computed, inject, ref } from "vue"

import { homeSummary } from "@/data/homeSummary"
import { formatCurrency } from "@/utils/formatters"

const __ = inject("$translate")
const dayjs = inject("$dayjs")

const slip = computed(() => homeSummary.data?.last_salary_slip)
const holiday = computed(() => homeSummary.data?.next_holiday)

// Nominal gaji disembunyikan secara default; pilihan disimpan di perangkat ini saja
const STORAGE_KEY = "hrms:show_salary_amount"
const readPref = () => {
	try {
		return localStorage.getItem(STORAGE_KEY) === "1"
	} catch {
		return false
	}
}
const showAmount = ref(readPref())
const toggleAmount = () => {
	showAmount.value = !showAmount.value
	try {
		localStorage.setItem(STORAGE_KEY, showAmount.value ? "1" : "0")
	} catch {
		// abaikan: mode privat / storage diblokir
	}
}
</script>
