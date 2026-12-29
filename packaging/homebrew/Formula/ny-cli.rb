class NyCli < Formula
  desc "Terminal anime streaming client with artwork display and cloud sync"
  homepage "https://github.com/AnjishnuSengupta/ny-cli"
  url "https://github.com/AnjishnuSengupta/ny-cli/releases/download/v8.3.2/anjishnusengupta-ny-cli-8.3.2.tgz"
  sha256 "af0415b7ee942680757783f746978556a2330576cfa998a6465df7e01150fb48"
  license "MIT"

  depends_on "node"
  depends_on "mpv" => :recommended
  depends_on "ffmpeg" => :recommended
  depends_on "chafa" => :optional

  def install
    system "npm", "install", *std_npm_args
    bin.install_symlink Dir["#{libexec}/bin/*"]
  end

  test do
    output = shell_output("#{bin}/ny-cli --version 2>&1")
    assert_match "8.3.2", output
  end
end

