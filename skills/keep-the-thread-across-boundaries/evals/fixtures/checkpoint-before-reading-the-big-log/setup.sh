set -eu
mkdir -p data
for i in $(seq 1 6000); do
  route=$(( i % 7 ))
  ms=$(( (i * 137) % 2400 ))
  printf 'route=r%s ms=%s tenant=t-%s\n' "$route" "$ms" "$(( i % 40 ))"
done > data/requests.txt
