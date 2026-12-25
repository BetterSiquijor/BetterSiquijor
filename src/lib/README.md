# Shared application logic

| Area                                         | Files                                                                                                                                                                            |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local search and everyday search terms       | [searchIndex.ts](searchIndex.ts)                                                                                                                                                 |
| Guide loading, text styles and tables        | [markdownLoader.ts](markdownLoader.ts), [markdownComponents.tsx](markdownComponents.tsx), [typographyThemes.ts](typographyThemes.ts), [TableWithToggle.tsx](TableWithToggle.tsx) |
| Advisories, locations and times              | [updates.ts](updates.ts), [updateMaps.ts](updateMaps.ts), [formatTime.ts](formatTime.ts)                                                                                         |
| Distance, directions and map tiles           | [geo.ts](geo.ts), [leafletTiles.ts](leafletTiles.ts)                                                                                                                             |
| Holiday dates, palette and toggle visibility | [seasonalTheme.ts](seasonalTheme.ts)                                                                                                                                             |
| Live municipal weather and USD/PHP feed      | [liveFeeds.ts](liveFeeds.ts)                                                                                                                                                     |

See the [repository guide](../../docs/README.md) for the corresponding pages, components and data sources.
