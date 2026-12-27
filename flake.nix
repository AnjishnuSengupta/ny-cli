{
  description = "NY-CLI — Terminal anime streaming client with artwork display and cloud sync";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      supportedSystems = [
        "x86_64-linux"
        "aarch64-linux"
        "aarch64-darwin"
        "x86_64-darwin"
      ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in
    {
      packages = forAllSystems (system:
        let
          pkgs = import nixpkgs { inherit system; };
          runtimeDeps = with pkgs; [
            mpv
            ffmpeg
            chafa
          ];
        in
        {
          default = pkgs.buildNpmPackage {
            pname = "ny-cli";
            version = "8.2.0";
            src = ./.;

            nodejs = pkgs.nodejs_22;
            # Update this SRI hash on dependency changes by running `nix build` once
            # and replacing with the hash reported by Nix.
            npmDepsHash = pkgs.lib.fakeHash;

            dontNpmBuild = true;
            npmFlags = [ "--ignore-scripts" ];

            nativeBuildInputs = [ pkgs.makeWrapper ];

            postInstall = ''
              wrapProgram $out/bin/ny-cli \
                --prefix PATH : ${pkgs.lib.makeBinPath runtimeDeps}
            '';

            meta = with pkgs.lib; {
              description = "Terminal anime streaming client with Ink UI, artwork display, and cloud sync";
              homepage = "https://github.com/AnjishnuSengupta/ny-cli";
              license = licenses.mit;
              mainProgram = "ny-cli";
              platforms = platforms.unix;
            };
          };
        });

      apps = forAllSystems (system: {
        default = {
          type = "app";
          program = "${self.packages.${system}.default}/bin/ny-cli";
        };
      });
    };
}
