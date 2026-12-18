<template>
	<ion-app>
		<ion-router-outlet id="main-content" />
		<Toasts />

		<InstallPrompt />
	</ion-app>
</template>

<script setup>
import { onBeforeUnmount, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { IonApp, IonRouterOutlet } from "@ionic/vue"

import { Toasts } from "frappe-ui"

import InstallPrompt from "@/components/InstallPrompt.vue"
import { showNotification } from "@/utils/pushNotifications"
import { session } from "@/data/session"
import { checkinRequired, isAllowedBeforeCheckin, refreshCheckinGate } from "@/data/checkinGate"

// Otoexpert: app dibuka lagi (mis. keesokan harinya) -> periksa lagi apakah wajib absen masuk
const route = useRoute()
const router = useRouter()

const onVisibilityChange = () => {
	if (document.visibilityState === "visible" && session.isLoggedIn) refreshCheckinGate()
}
document.addEventListener("visibilitychange", onVisibilityChange)
onBeforeUnmount(() => document.removeEventListener("visibilitychange", onVisibilityChange))

watch(checkinRequired, (required) => {
	if (required && route.name && !isAllowedBeforeCheckin(route.name)) router.replace({ name: "Home" })
})

onMounted(() => {
	window?.frappePushNotification?.onMessage((payload) => {
		showNotification(payload)
	})

	const splashScreen = document.getElementById("splash-screen")
	if (splashScreen) {
		setTimeout(() => {
			splashScreen.classList.add("hide")
			setTimeout(() => splashScreen.remove(), 500)
		}, 700)
	}
})
</script>
