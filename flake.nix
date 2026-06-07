{
  description = "robotax development shell";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixpkgs-unstable";

  outputs =
    { nixpkgs, ... }:
    let
      eachSystem =
        f:
        nixpkgs.lib.genAttrs
          [
            "aarch64-darwin"
            "x86_64-darwin"
            "x86_64-linux"
          ]
          (
            system:
            f {
              pkgs = import nixpkgs { inherit system; };
            }
          );
    in
    {
      devShells = eachSystem (
        { pkgs }:
        {
          default = pkgs.mkShell {
            packages = [
              pkgs.nodejs_24
              pkgs.qpdf
              pkgs.poppler-utils
            ];
          };
        }
      );
    };
}
