import type { Challenge } from "@/lib/types";

type Example = Pick<Challenge, "id" | "short" | "category" | "time" | "description" | "steps"> & {
  photo: string;
};

const examples: Example[] = [
  { id: "chicken", short: "Make Friday chicken", category: "kitchen", time: "30 minutes",
    photo: "chicken", description: "Make something crispy and share a bite while it is still warm.",
    steps: ["Choose chicken or tofu.", "Cook it until crisp and finish with your favorite sauce.", "Photograph the plate as you served it."] },
  { id: "noodles", short: "Build a cold noodle bowl", category: "kitchen", time: "15 minutes",
    photo: "noodles", description: "Give a bowl of chilled noodles one bright, crunchy topping.",
    steps: ["Cook and rinse the noodles.", "Add a sauce and whatever vegetables look good.", "Take a photo before mixing it together."] },
  { id: "slow-breakfast", short: "Breakfast before my phone", category: "self", time: "10 minutes",
    photo: "quiet-breakfast", description: "Give breakfast ten quiet minutes before looking at a screen.",
    steps: ["Make an easy breakfast.", "Put your phone somewhere out of reach while you eat.", "Keep a photo of the moment if you like."] },
  { id: "colorful-plate", short: "Find three colors for dinner", category: "kitchen", time: "20 minutes",
    photo: "meal-3", description: "Put three different colors on a plate from ingredients you already have.",
    steps: ["Pick a base you enjoy.", "Find three colors in your fridge or pantry.", "Arrange them together and take a photo."] },
  { id: "table-for-one", short: "Set a table for one", category: "self", time: "5 minutes",
    photo: "table", description: "Use the cup, plate, or napkin you usually save for company.",
    steps: ["Choose one thing you love using.", "Set a place for yourself and sit down to enjoy it.", "Save a photo of your table."] },
  { id: "new-turn", short: "Take one unfamiliar turn", category: "outside", time: "Your own pace",
    photo: "walk", description: "On a familiar walk, take one safe turn you usually pass.",
    steps: ["Start along a familiar route.", "Choose a safe side path you have not explored.", "Photograph one detail you would have missed."] },
  { id: "leftover-lunch", short: "Give leftovers a second day", category: "kitchen", time: "15 minutes",
    photo: "meal-1", description: "Turn yesterday’s food into a lunch you look forward to.",
    steps: ["Pick two leftovers that go together.", "Add one fresh topping or a new seasoning.", "Photograph your version."] },
  { id: "ordinary-joy", short: "Notice one ordinary joy", category: "self", time: "5 minutes",
    photo: "soo-life", description: "Notice something small you enjoyed today and keep a photo of it.",
    steps: ["Think of one ordinary moment you enjoyed.", "Photograph a detail that reminds you of it.", "Add one line about what made you notice."] },
  { id: "cook-for-two", short: "Make enough for two", category: "kitchen", time: "25 minutes",
    photo: "rice-2", description: "Make a second serving for someone nearby or for tomorrow.",
    steps: ["Choose a dish you are comfortable making.", "Set aside a second portion before serving.", "Take a photo of the two portions."] },
];

const categoryLabels = { kitchen: "In the kitchen", outside: "Move a little", self: "A moment for you" };

export const archiveExamples: Record<string, Challenge> = Object.fromEntries(
  examples.map(({ photo, ...example }) => {
    const image = `/assets/${photo}.jpg`;
    return [example.id, {
      ...example,
      title: example.short,
      categoryLabel: categoryLabels[example.category],
      image,
      cover: image,
      ingredients: [{ name: example.category === "kitchen" ? "Ingredients you have on hand" : "A few minutes for yourself" }],
      tiny: "Start with the first step",
      tinyText: example.steps[0],
      full: example.short,
      fullText: example.description,
    }];
  }),
);
