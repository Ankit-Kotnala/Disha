#!/usr/bin/env swift
// Read-only PDF inspection. Rendering writes PNG previews only when --render-dir is supplied.
// Example: CLANG_MODULE_CACHE_PATH=/private/tmp/ol-clang-cache \
//   SWIFT_MODULECACHE_PATH=/private/tmp/ol-swift-cache \
//   swift scripts/check-study-guide-pdfs.swift --summary-only --render-dir /private/tmp/guide-previews public/study-guides/*-study-guide.pdf
import Foundation
import PDFKit
import AppKit

struct Options {
    var paths: [String] = []
    var renderDirectory: String?
    var includeText = true
    var renderPages: [Int] = []
}

func jsonPrint(_ object: Any) {
    do {
        let bytes = try JSONSerialization.data(withJSONObject: object, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes])
        print(String(data: bytes, encoding: .utf8) ?? "{}")
    } catch { print("{\"status\":\"failed\",\"error\":\"JSON serialization failed\"}") }
}

func parseOptions() -> Options? {
    var result = Options()
    let args = Array(CommandLine.arguments.dropFirst())
    var index = 0
    while index < args.count {
        let argument = args[index]
        if argument == "--help" || argument == "-h" {
            print("Usage: swift scripts/check-study-guide-pdfs.swift [--summary-only] [--render-dir DIRECTORY] [--render-pages 1,8,20] PDF ...\nDefault JSON includes extracted text per page. Page numbers are one-based. Margin warnings are advisory; figures and intentional headers/footers require visual review.")
            return nil
        } else if argument == "--summary-only" { result.includeText = false }
        else if argument == "--render-dir" || argument == "--render-pages" {
            index += 1
            guard index < args.count else { jsonPrint(["status":"failed", "error":"Missing value for " + argument]); exit(2) }
            if argument == "--render-dir" { result.renderDirectory = args[index] }
            else {
                let pieces = args[index].split(separator: ",")
                let values = pieces.compactMap { Int($0.trimmingCharacters(in:.whitespaces)) }
                guard !values.isEmpty && values.count == pieces.count && values.allSatisfy({ $0 > 0 }) else { jsonPrint(["status":"failed", "error":"Render pages must be positive one-based numbers"]); exit(2) }
                result.renderPages = values
            }
        } else if argument.hasPrefix("--") { jsonPrint(["status":"failed", "error":"Unknown option " + argument]); exit(2) }
        else { result.paths.append(argument) }
        index += 1
    }
    guard !result.paths.isEmpty else { jsonPrint(["status":"failed", "error":"Supply at least one PDF path"]); exit(2) }
    return result
}

func rectJSON(_ rect: CGRect) -> [String: Double] {
    if rect.isNull || rect.isInfinite { return [:] }
    return ["x":Double(rect.minX), "y":Double(rect.minY), "width":Double(rect.width), "height":Double(rect.height)]
}

func percentile(_ sorted: [Int], _ fraction: Double) -> Int {
    guard !sorted.isEmpty else { return 0 }
    return sorted[min(sorted.count - 1, Int(Double(sorted.count - 1) * fraction))]
}

func outlines(_ root: PDFOutline?, document: PDFDocument, parent: [String] = []) -> [[String: Any]] {
    guard let root = root else { return [] }
    var result: [[String:Any]] = []
    for index in 0..<root.numberOfChildren {
        guard let child = root.child(at: index) else { continue }
        let title = child.label ?? "Untitled bookmark"
        let destination = child.destination ?? (child.action as? PDFActionGoTo)?.destination
        var item: [String: Any] = ["title":title, "depth":parent.count, "path":parent + [title]]
        if let page = destination?.page { item["page"] = document.index(for: page) + 1 }
        result.append(item)
        result.append(contentsOf: outlines(child, document: document, parent: parent + [title]))
    }
    return result
}

func chooseRenderPages(_ pageReports: [[String: Any]], override: [Int]) -> [(Int,String)] {
    if !override.isEmpty { return override.map { ($0,"explicit page") } }
    guard !pageReports.isEmpty else { return [] }
    var selected: [(Int,String)] = [(1,"cover")]
    func addFirst(_ reason: String, limit: Int, where predicate: ([String:Any]) -> Bool) {
        var added = 0
        for report in pageReports where predicate(report) {
            guard added < limit, let page = report["page"] as? Int else { continue }
            if !selected.contains(where: { $0.0 == page }) { selected.append((page,reason)); added += 1 }
        }
    }
    addFirst("code example",limit:2) { ($0["codeSignals"] as? Int ?? 0) >= 2 }
    addFirst("diagram",limit:2) { $0["hasDiagramCaption"] as? Bool ?? false }
    addFirst("references",limit:1) { $0["isReferencePage"] as? Bool ?? false }
    addFirst("low-text advisory",limit:1) { ($0["bodyCharacters"] as? Int ?? 999) < 240 && ($0["page"] as? Int ?? 0) > 1 }
    if selected.count < 4 {
        let middle = max(1,pageReports.count/2)
        if !selected.contains(where:{$0.0 == middle}) { selected.append((middle,"middle of book")) }
        if !selected.contains(where:{$0.0 == pageReports.count}) { selected.append((pageReports.count,"last page")) }
    }
    return selected
}

func inspect(path: String, options: Options) -> [String:Any] {
    let fileURL = URL(fileURLWithPath: path).standardizedFileURL
    guard let document = PDFDocument(url: fileURL) else { return ["path":fileURL.path,"status":"failed","error":"PDF could not be opened"] }
    if document.isLocked { return ["path":fileURL.path,"status":"failed","error":"PDF is locked"] }
    var pageReports: [[String:Any]] = []
    let outlineItems = outlines(document.outlineRoot,document:document)
    let referenceHeading = outlineItems.first { item in
        let title = (item["title"] as? String ?? "").lowercased()
        return (item["depth"] as? Int ?? 99) <= 1 && (title.contains("reading and video") || title.contains("reference library") || title == "references")
    }
    let referenceStart = referenceHeading?["page"] as? Int
    let referenceEnd = referenceStart.flatMap { start in outlineItems.first { ($0["depth"] as? Int ?? 99) <= 1 && ($0["page"] as? Int ?? 0) > start }?["page"] as? Int } ?? (document.pageCount + 1)
    var totalCharacters = 0, internalLinks = 0, externalLinks = 0, unknownLinks = 0
    var outsidePageTotal = 0, marginWarnings = 0
    var suspicious: [[String:Any]] = []
    var externalURLs = Set<String>()
    for index in 0..<document.pageCount {
        guard let page = document.page(at: index) else { continue }
        let text = page.string ?? ""
        let trimmed = text.trimmingCharacters(in:.whitespacesAndNewlines)
        let visibleCharacters = trimmed.filter { !$0.isWhitespace }.count
        totalCharacters += text.count
        let lower = text.lowercased()
        let media = page.bounds(for:.mediaBox)
        let crop = page.bounds(for:.cropBox)
        let printable = CGRect(x:media.minX + 18.0*72.0/25.4,
                               y:media.minY + 21.0*72.0/25.4,
                               width:media.width - 36.0*72.0/25.4,
                               height:media.height - 40.0*72.0/25.4)
        let bodyText = page.selection(for:printable)?.string ?? ""
        let bodyVisibleCharacters = bodyText.filter { !$0.isWhitespace }.count
        var textBounds = CGRect.null
        var bodyTextBounds = CGRect.null
        var outsidePage = 0, outsideMargins = 0
        var outOfPageSamples: [[String:Any]] = []
        let nativeCharacters = page.numberOfCharacters
        for characterIndex in 0..<nativeCharacters {
            let bounds = page.characterBounds(at:characterIndex)
            if bounds.isEmpty || bounds.isNull || bounds.isInfinite || !bounds.width.isFinite || !bounds.height.isFinite { continue }
            textBounds = textBounds.union(bounds)
            if printable.contains(CGPoint(x:bounds.midX,y:bounds.midY)) { bodyTextBounds = bodyTextBounds.union(bounds) }
            if !media.insetBy(dx:-1,dy:-1).contains(bounds) {
                outsidePage += 1
                if outOfPageSamples.count < 8 { outOfPageSamples.append(["characterIndex":characterIndex,"bounds":rectJSON(bounds)]) }
            }
            if index > 0 && !printable.insetBy(dx:-1,dy:-1).contains(bounds) { outsideMargins += 1 }
        }
        var links: [[String:Any]] = []
        for annotation in page.annotations where annotation.type == "Link" {
            if let urlAction = annotation.action as? PDFActionURL, let url = urlAction.url {
                externalLinks += 1; externalURLs.insert(url.absoluteString)
                links.append(["kind":"external","url":url.absoluteString])
            } else if let action = annotation.action as? PDFActionGoTo {
                internalLinks += 1
                var item: [String:Any] = ["kind":"internal"]
                if let target = action.destination.page { item["page"] = document.index(for:target) + 1 }
                links.append(item)
            } else if annotation.value(forAnnotationKey:PDFAnnotationKey(rawValue:"Dest")) != nil {
                internalLinks += 1; links.append(["kind":"internal","destination":"PDF named or direct destination"])
            } else { unknownLinks += 1; links.append(["kind":"unclassified"]) }
        }
        let diagram = text.contains("\u{fffc}")
        let references = referenceStart.map { index+1 >= $0 && index+1 < referenceEnd } ?? (lower.contains("reading and video library") || lower.contains("references &") || lower.contains("references and") || lower.contains("read next") || lower.contains("reference library") || lower.contains("sources and further") || lower.contains("video/course"))
        let codeLinePattern = #"^\s*(#include|def\s|import\s|from\s|class\s|public\s|private\s|const\s|let\s|var\s|std::|int\s|void\s|return\s|print\(|assert\s|if\s*\(|for\s*\(|for\s+\w+\s+in\s|[A-Za-z_][A-Za-z0-9_]*\s*=)"#
        let codeLines = text.components(separatedBy:.newlines).filter { $0.range(of:codeLinePattern,options:.regularExpression) != nil }
        let codeSignals = codeLines.count
        var report: [String:Any] = ["page":index+1,"label":page.label ?? String(index+1),"characters":text.count,"nonWhitespaceCharacters":visibleCharacters,"bodyCharacters":bodyText.count,"bodyNonWhitespaceCharacters":bodyVisibleCharacters,"lines":text.components(separatedBy:.newlines).count,"mediaBox":rectJSON(media),"cropBox":rectJSON(crop),"textBounds":rectJSON(textBounds),"bodyTextBounds":rectJSON(bodyTextBounds),"outsidePageCharacters":outsidePage,"outsideReferenceMarginCharacters":outsideMargins,"codeSignals":codeSignals,"hasDiagramCaption":diagram,"isReferencePage":references,"links":links]
        if options.includeText { report["text"] = text }
        else { report["textPreview"] = String(trimmed.prefix(200)) }
        if !outOfPageSamples.isEmpty { report["outOfPageSamples"] = outOfPageSamples }
        if outsidePage > 0 { outsidePageTotal += outsidePage }
        if outsideMargins > 0 { marginWarnings += 1 }
        if index > 0 && bodyVisibleCharacters < 240 {
            suspicious.append(["page":index+1,"characters":text.count,"bodyCharacters":bodyText.count,"reason":bodyVisibleCharacters == 0 ? "No extractable text: may be blank or graphics-only" : "Very little text: inspect for an orphan heading, oversized block, or intentional figure","preview":String(trimmed.prefix(260)),"requiresVisualReview":true])
        }
        pageReports.append(report)
    }
    let sortedCounts = pageReports.compactMap { $0["characters"] as? Int }.sorted()
    var rendered: [[String:Any]] = []
    if let directory = options.renderDirectory {
        let outputURL = URL(fileURLWithPath:directory,isDirectory:true).standardizedFileURL
        do {
            try FileManager.default.createDirectory(at:outputURL,withIntermediateDirectories:true)
            let basename = fileURL.deletingPathExtension().lastPathComponent
            for (number,reason) in chooseRenderPages(pageReports,override:options.renderPages) {
                guard number > 0 && number <= document.pageCount,let page = document.page(at:number-1) else { continue }
                let image = page.thumbnail(of:NSSize(width:1200,height:1700),for:.mediaBox)
                guard let tiff = image.tiffRepresentation,let bitmap = NSBitmapImageRep(data:tiff),let data = bitmap.representation(using:.png,properties:[:]) else { continue }
                let target = outputURL.appendingPathComponent(basename + "-page-" + String(format:"%03d",number) + ".png")
                try data.write(to:target)
                rendered.append(["page":number,"reason":reason,"path":target.path,"width":bitmap.pixelsWide,"height":bitmap.pixelsHigh])
            }
        } catch { rendered.append(["error":"Could not write one or more preview images","detail":String(describing:type(of:error))]) }
    }
    return ["path":fileURL.path,"status":"inspected","pageCount":document.pageCount,"totalCharacters":totalCharacters,"charactersPerPage":["minimum":sortedCounts.first ?? 0,"p10":percentile(sortedCounts,0.1),"median":percentile(sortedCounts,0.5),"p90":percentile(sortedCounts,0.9),"maximum":sortedCounts.last ?? 0],"outlineCount":outlineItems.count,"outline":outlineItems,"linkAnnotations":["internal":internalLinks,"external":externalLinks,"unclassified":unknownLinks],"uniqueExternalURLs":externalURLs.sorted(),"outsidePageCharacters":outsidePageTotal,"pagesWithTextInReferenceMargins":marginWarnings,"suspiciousLowTextPages":suspicious,"renderedImages":rendered,"pages":pageReports]
}

if let options = parseOptions() {
    let reports = options.paths.map { inspect(path:$0,options:options) }
    jsonPrint(["status":reports.contains(where:{$0["status"] as? String == "failed"}) ? "failed" : "inspected","notes":["Page numbers are one-based. Extracted text and glyph bounds are PDFKit observations, not a complete accessibility or visual-layout audit.","Low-text pages are advisory: diagrams, covers, and intentional separators can be valid. Review the rendered preview before deciding.","Reference margins use 18mm left/right, 19mm top, 21mm bottom after the cover; intentionally placed headers/footers can be outside them.","Glyphs more than 1 point outside the media box are flagged separately. A clipped drawing without extractable glyphs may not be detected."],"documents":reports])
    if reports.contains(where:{$0["status"] as? String == "failed"}) { exit(1) }
}
