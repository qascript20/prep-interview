import AVFoundation
import CoreGraphics
import CoreImage
import CoreVideo
import Foundation
import ImageIO

let args = CommandLine.arguments
guard args.count == 3 else {
    fputs("Usage: render-fallback.swift <portrait-image> <output-directory>\n", stderr)
    exit(2)
}

let posterURL = URL(fileURLWithPath: args[1])
let outputURL = URL(fileURLWithPath: args[2], isDirectory: true)
try FileManager.default.createDirectory(at: outputURL, withIntermediateDirectories: true)
guard let source = CGImageSourceCreateWithURL(posterURL as CFURL, nil),
      let cgImage = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
    fatalError("Could not open the interviewer poster image")
}

let sourceImage = CIImage(cgImage: cgImage)
let renderer = CIContext(options: [.useSoftwareRenderer: false])
let width = 1280
let height = 720
let fps: Int32 = 24
let frames = 120
let states: [(String, Double)] = [
    ("idle", 0.0), ("listening", 0.7), ("thinking", 1.2),
    ("speaking", 2.1), ("welcome", 0.4), ("completed", 2.8)
]

for (state, phase) in states {
    let destination = outputURL.appendingPathComponent("\(state).mp4")
    try? FileManager.default.removeItem(at: destination)
    let writer = try AVAssetWriter(outputURL: destination, fileType: .mp4)
    let compression: [String: Any] = [
        AVVideoAverageBitRateKey: 650_000,
        AVVideoExpectedSourceFrameRateKey: fps,
        AVVideoMaxKeyFrameIntervalKey: 48,
        AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel
    ]
    let settings: [String: Any] = [
        AVVideoCodecKey: AVVideoCodecType.h264,
        AVVideoWidthKey: width,
        AVVideoHeightKey: height,
        AVVideoCompressionPropertiesKey: compression
    ]
    let input = AVAssetWriterInput(mediaType: .video, outputSettings: settings)
    input.expectsMediaDataInRealTime = false
    let attributes: [String: Any] = [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
        kCVPixelBufferWidthKey as String: width,
        kCVPixelBufferHeightKey as String: height,
        kCVPixelBufferIOSurfacePropertiesKey as String: [:]
    ]
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: attributes)
    guard writer.canAdd(input) else { fatalError("Could not add video writer input") }
    writer.add(input)
    writer.startWriting()
    writer.startSession(atSourceTime: .zero)

    let sourceExtent = sourceImage.extent
    let baseScale = max(Double(width) / sourceExtent.width, Double(height) / sourceExtent.height)
    let bounds = CGRect(x: 0, y: 0, width: width, height: height)
    let colorSpace = CGColorSpaceCreateDeviceRGB()

    for frame in 0..<frames {
        while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.002) }
        guard let pool = adaptor.pixelBufferPool else { fatalError("Could not create frame buffer") }
        var optionalBuffer: CVPixelBuffer?
        guard CVPixelBufferPoolCreatePixelBuffer(kCFAllocatorDefault, pool, &optionalBuffer) == kCVReturnSuccess,
              let buffer = optionalBuffer else { fatalError("Could not allocate video frame") }

        let progress = Double(frame) / Double(frames)
        let angle = progress * .pi * 2 + phase
        let zoom = 1.018 + (1 - cos(angle)) * 0.004
        let scale = baseScale * zoom
        let imageWidth = sourceExtent.width * scale
        let imageHeight = sourceExtent.height * scale
        let drift = 1.4
        let offsetX = (Double(width) - imageWidth) / 2 + sin(angle) * drift
        let offsetY = (Double(height) - imageHeight) / 2 + cos(angle) * drift * 0.22
        let normalized = sourceImage.transformed(by: CGAffineTransform(translationX: -sourceExtent.minX, y: -sourceExtent.minY))
        let transformed = normalized
            .transformed(by: CGAffineTransform(scaleX: scale, y: scale))
            .transformed(by: CGAffineTransform(translationX: offsetX, y: offsetY))
            .cropped(to: bounds)

        renderer.render(transformed, to: buffer, bounds: bounds, colorSpace: colorSpace)
        let time = CMTime(value: Int64(frame), timescale: fps)
        if !adaptor.append(buffer, withPresentationTime: time) {
            fatalError("Failed to append \(state) frame: \(writer.error?.localizedDescription ?? "unknown error")")
        }
    }

    input.markAsFinished()
    let completed = DispatchSemaphore(value: 0)
    writer.finishWriting { completed.signal() }
    completed.wait()
    guard writer.status == .completed else {
        fatalError("Could not write \(state) clip: \(writer.error?.localizedDescription ?? "unknown error")")
    }
    print("Rendered \(destination.lastPathComponent)")
}
