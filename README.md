# Log10x Configuration

Configuration for [Log10x](https://www.log10x.com/?utm_source=github&utm_medium=readme&utm_campaign=config&utm_content=hero), which reduces the volume and cost of logs before they reach Splunk, Datadog, Elasticsearch and other log platforms.

Fork this repository, edit the app you run, and point the engine at your fork.

## Get started

1. [Install the engine](https://doc.log10x.com/install/#engine) so that the `tenx` command is on the path.
2. [Fork this repository](https://github.com/log-10x/config/fork) and clone the fork.
3. From the clone, run the `dev` app on the sample log. It prints counts per log pattern.

   ```bash
   export TENX_CONFIG="$PWD"
   tenx @apps/dev inputFilePath "$PWD/data/sample/otel-sample.log"
   ```

   For a container, see [Docker](https://doc.log10x.com/install/docker/).

4. Open the `config.yaml` of the app you want from the table below, and uncomment the inputs and outputs you need.
5. Set the options of each one in its folder under `pipelines/`.

To have running engines pull changes from your fork, see [GitHub configuration](https://doc.log10x.com/config/github/).

## Apps

| App | What it does | Config | Docs |
|-----|--------------|--------|------|
| **Reporter** | Shows which log patterns drive cost before they reach the log platform. | [`apps/reporter/`](apps/reporter/config.yaml) | [Overview](https://doc.log10x.com/apps/reporter/), [run](https://doc.log10x.com/apps/reporter/run/) |
| **Receiver** | Caps the volume of each log pattern, with an action for lines over the cap. | [`apps/receiver/`](apps/receiver/config.yaml) | [Overview](https://doc.log10x.com/apps/receiver/), [run](https://doc.log10x.com/apps/receiver/run/) |
| **Retriever** | Searches logs kept in S3 and sends the matching lines to a log platform on demand. | [`apps/retriever/`](apps/retriever/) | [Overview](https://doc.log10x.com/apps/retriever/), [run](https://doc.log10x.com/apps/retriever/run/) |
| **Compiler** | Optional. Builds symbol libraries from source code and binaries. | [`apps/compiler/`](apps/compiler/config.yaml) | [Overview](https://doc.log10x.com/compile/), [test](https://doc.log10x.com/compile/test/) |
| **Dev** | Runs log files through the engine on the local machine. | [`apps/dev/`](apps/dev/config.yaml) | [Docker](https://doc.log10x.com/install/docker/) |

## Pipeline settings

Each folder, or each module folder inside it, holds a `config.yaml` with the default settings. Most also have a `schema.json` that validates it.

### Run pipeline

| Settings for | Folder | Docs |
|--------------|--------|------|
| Forwarder inputs | `pipelines/run/input/forwarder/` | [Forwarders](https://doc.log10x.com/run/input/forwarder/) |
| Analyzer inputs | `pipelines/run/input/analyzer/` | [Analyzers](https://doc.log10x.com/run/input/analyzer/) |
| Object storage input | `pipelines/run/input/objectStorage/` | [Object storage](https://doc.log10x.com/run/input/objectStorage/) |
| Added fields, such as level and Kubernetes names | `pipelines/run/initialize/` | [Initialize](https://doc.log10x.com/run/initialize/) |
| Event transforms | `pipelines/run/transform/` | [Transform](https://doc.log10x.com/run/transform/) |
| Aggregation | `pipelines/run/aggregate/` | [Aggregate](https://doc.log10x.com/run/aggregate/) |
| Receiver caps and actions | `pipelines/run/receive/` | [Receiver](https://doc.log10x.com/apps/receiver/) |
| Event outputs | `pipelines/run/output/event/` | [Event output](https://doc.log10x.com/run/output/event/) |
| Metric outputs | `pipelines/run/output/metric/` | [Metric output](https://doc.log10x.com/run/output/metric/) |

### Compile pipeline

| Settings for | Folder | Docs |
|--------------|--------|------|
| Pulling from GitHub, Docker, Helm and others | `pipelines/compile/pull/` | [Pull](https://doc.log10x.com/compile/pull/) |
| Source and binary scanners | `pipelines/compile/scanners/` | [Scan](https://doc.log10x.com/compile/scan/) |
| Linking symbol libraries | `pipelines/compile/link/` | [Compile](https://doc.log10x.com/compile/) |
| Pushing symbol libraries | `pipelines/compile/push/` | [Compile](https://doc.log10x.com/compile/) |

## Configuration reference

| Format | Used for | Docs |
|--------|----------|------|
| YAML | App and module settings | [YAML](https://doc.log10x.com/config/yaml/) |
| JSON | REST requests and schemas | [JSON](https://doc.log10x.com/config/json/) |
| JavaScript | Scripts and expressions | [JavaScript](https://doc.log10x.com/config/javascript/) |
| Command line | Launch arguments | [CLI](https://doc.log10x.com/config/cli/) |

## License

The configuration files are [MIT licensed](LICENSE).

The Log10x engine is free on up to 10 nodes with no licence token, and priced per node above that. See [pricing](https://www.log10x.com/pricing).
