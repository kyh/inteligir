import ExpoModulesCore
import WebKit

public class WebDatabasesModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WebDatabases")

    AsyncFunction("removeWebDatabases") { () async -> Void in
      await removeIndexedDB()
    }
  }
}

// the default store is the one every web view in the app keeps its pages' data in
@MainActor
private func removeIndexedDB() async {
  await WKWebsiteDataStore.default().removeData(
    ofTypes: [WKWebsiteDataTypeIndexedDBDatabases],
    modifiedSince: .distantPast
  )
}
