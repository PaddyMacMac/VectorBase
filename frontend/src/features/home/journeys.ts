// These examples correspond to the three products installed by V2__demonstration_products.sql.
export const journeys = [
  {
    topic: "DIY",
    request: "A tool for driving nails",
    match: "Hammer",
    reason:
      "A hammer drives nails into wood. The action is the clue, even though the search never names the tool.",
  },
  {
    topic: "Baking",
    request: "A crisp fruit for baking",
    match: "Apple",
    reason:
      "An apple fits both clues. Its description mentions a crisp texture and baking.",
  },
  {
    topic: "Smoothies",
    request: "A sweet smoothie ingredient",
    match: "Banana",
    reason:
      "A banana adds sweetness to a smoothie. Its description connects that use with the fruit.",
  },
] as const;

export const promptFor = (
  journeyIndex: number,
  semanticEnabled: boolean,
): string => {
  const journey = journeys[journeyIndex] ?? journeys[0];
  return semanticEnabled ? journey.request : journey.match;
};
