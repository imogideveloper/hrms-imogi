<template>
	<ion-tab-bar
		v-show="!checkinRequired"
		slot="bottom"
		class="bg-white shadow-md sm:w-96 py-2 pb-2 standalone:pb-safe-bottom"
	>
		<ion-tab-button
			v-for="item in tabItems"
			:key="item.title"
			:tab="item.title"
			:href="item.route"
			:class="[
				'bg-white text-xs gap-[3px] !hover:border-gray-300 !hover:text-[#0047BA] transition active:scale-95',
				route.path === item.route ? 'text-[#0047BA] font-bold' : 'text-[#566275] font-bold',
			]"
		>
			<span
				class="w-[52px] h-[30px] rounded-[15px] flex items-center justify-center"
				:style="{ background: route.path === item.route ? '#DFE9FA' : 'transparent' }"
			>
				<component :is="item.icon" class="h-[22px] w-[22px]" />
			</span>
			<div>{{ item.title }}</div>
		</ion-tab-button>
	</ion-tab-bar>
</template>

<script setup>
import { useRoute } from "vue-router"

import { IonTabBar, IonTabButton, IonLabel } from "@ionic/vue"

import HomeIcon from "@/components/icons/HomeIcon.vue"
import LeaveIcon from "@/components/icons/LeaveIcon.vue"
import ExpenseIcon from "@/components/icons/ExpenseIcon.vue"
import SalaryIcon from "@/components/icons/SalaryIcon.vue"
import AttendanceIcon from "@/components/icons/AttendanceIcon.vue"
import OvertimeIcon from "@/components/icons/OvertimeIcon.vue"
import { inject } from "vue"
import { checkinRequired } from "@/data/checkinGate"

const __ = inject("$translate")

const route = useRoute()

const tabItems = [
	{
		icon: HomeIcon,
		title: __("Home"),
		route: "/home",
	},
	{
		icon: AttendanceIcon,
		title: __("Attendance"),
		route: "/dashboard/attendance",
	},
	{
		icon: LeaveIcon,
		title: __("Leaves"),
		route: "/dashboard/leaves",
	},
	// Otoexpert: tab Expenses diganti Lembur (plan-hrms-mobile-ui.md); rute expense-claims tetap ada
	{
		icon: OvertimeIcon,
		title: __("Overtime"),
		route: "/dashboard/overtime",
	},
	{
		icon: SalaryIcon,
		title: __("Salary"),
		route: "/dashboard/salary-slips",
	},
]
</script>
