import type { Profile } from "./types";

/** Demo persona from Milestone 1: a working grandfather with low vision. All data is made up. */
export function seedProfile(token: string): Profile {
  return {
    token,
    name: "Robert Hayes",
    preferredName: "Robert",
    dob: "1958-04-12",
    phone: "(706) 555-0142",
    address: "418 Milledge Ave, Athens, GA 30601",
    insurance: { provider: "Peach Health PPO", memberId: "PHX448210937", groupId: "GRP-20931" },
    dietary: ["peanuts"],
    loyalty: [{ store: "freshmart", number: "FM-7730-1192" }],
    emergency: { name: "Dana Hayes (daughter)", phone: "(706) 555-0188" },
    prefs: {
      voiceGuidance: true,
      speechRate: 1,
      textSize: "large",
      highContrast: false,
      language: "en",
      extraTime: true,
      captions: true,
      haptics: true,
    },
    shareRules: {
      restaurant: ["name", "dietary"],
      grocery: ["loyalty"],
      clinic: ["name", "dob", "insurance", "phone"],
      bank: [],
    },
    trustedStores: {},
    createdAt: Date.now(),
  };
}
