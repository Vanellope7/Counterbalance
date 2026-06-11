import importlib.util
import sys
import time


def dynamic_import_function(file_path, function_name):
    module_name = file_path.split('/')[-1].replace('.', '_')

    # 加载模块
    spec = importlib.util.spec_from_file_location(module_name, file_path)
    module = importlib.util.module_from_spec(spec)
    sys.modules[module_name] = module
    spec.loader.exec_module(module)

    # 返回指定的函数
    return getattr(module, function_name)






if __name__ == "__main__":
    metrics = [
        #        'Max_element_C',
        #        'Max_element_significance_S',
        #        'Min_element_C',
        #        'Min_element_significance_S',
        #        'Outliers_element_C', 'Outliers_element_significance_S',
        #        'Skewness_value_C',
        # 'Skewness_value_S',
        #        'Discreteness_value_C', 'Discreteness_value_S',
        #        'Heavy_Tailedness_value_C', 'Heavy_Tailedness_value_S',
        #----------------
        #        'Rank_element_C',
        # 'Rank_element_S',
        #        'Max_value_C',
        # 'Max_value_S',
        # 'Min_value_C', 'Min_value_S',
        #----------------
        # 'Outliers_value_C', 'Outliers_value_S',
        #        'Clusters_element_C',
        'Clusters_element_significance_S',
        #        'MSE_value_C',
        #        'MSE_value_S',
        #        'MAE_value_C',
        #        'MAE_value_S'
               ]

    metrics_type_map = {
        # // utility_extra_epsilon 0.2
        # // O [percent]
        # // S [scope]
        # // T [percent, scope]
        # // V [scope]
        'Max_element_C': 'O',
        'Max_element_significance_S': 'S',
        'Min_element_C': 'O',
        'Min_element_significance_S': 'S',
        'Outliers_element_C': 'O',
        'Outliers_element_significance_S': 'S',
        'Skewness_value_C': 'T',
        'Skewness_value_S': 'V',
        'Discreteness_value_C': 'T',
        'Discreteness_value_S': 'V',
        'Heavy_Tailedness_value_C': 'T',
        'Heavy_Tailedness_value_S': 'V',
        'Rank_element_C': 'O',
        'Rank_element_S': 'V',
        'Max_value_C': 'T',
        'Max_value_S': 'V',
        'Min_value_C': 'T',
        'Min_value_S': 'V',
        'Outliers_value_C': 'T',
        'Outliers_value_S': 'V',
        'Clusters_element_C': 'O',
        'Clusters_element_significance_S': 'S',
        'MSE_value_C': 'T',
        'MSE_value_S': 'V',
        'MAE_value_C': 'T',
        'MAE_value_S': 'V',
    }


    generate_raw_data = dynamic_import_function('1. data_generator.py', 'generate_raw_data')
    # generate_prep_data = dynamic_import_function('2.1. DELPHI_data_preparation.py', 'generate_prep_data')
    # decision_tree_train = dynamic_import_function('2.2. DELPHI.py', 'decision_tree_train')
    # decision_tree_finetune = dynamic_import_function('2.3.finetune.py', 'decision_tree_finetune')
    # featureAnalysis = dynamic_import_function('2.4. featureAnalysis.py', 'featureAnalysis')
    # output_evaluation = dynamic_import_function('3. output_evaluation.py', 'output_evaluation')
    new_evaluation = dynamic_import_function('3.1 new_evaluation.py', 'new_evaluation')

    # v6.4 t=10 num=5
    # v6.3 t=10 num=3
    # v6.2 t=10 num=2
    # v6.1 t=5 num=2
    # v6 t=5 num=1

    # v6.1.0 t=40 num=100 min data test version

    # v6.0.5 t=200 data test version
    # v6.0.4 t=200 data test version

    # v6.0.3 t=200 num=5
    # v6.0.2 t=200 num=3
    # v6.0.1.1 t=40 num=1
    # v6.0.1 t=200 num=1
    # v6.0.0.1 t=200 num=1 length=2
    # 今天效果比较好的是 8.5
    # 8.7 是大数据300多
    # 8.8 长尾性的数据
    # 8.9
    # 9.2 MINs 1.0
    # 9.3 MINS 0.5
    # 9.4 MSEC 1.0
    # 10 ALL IN

    version = 'v12' #　change data feature

    version_des = '..............'

    # 本电脑跑了 MINS 0.5 （0 1） and MINS 1.0 （-1 0 1）


    # 小数据测试
    # 500 500 time =
    start = time.time()

    # 0.1, 0.3, 0.5, 0.7,0.9
    for epsilon in [0.1, 0.3, 0.5,0.7, 0.9]: #0.1,
        # Step 1: 生成训练数据 和 测试数据
        generate_raw_data(version, metrics, metrics_type_map, round(epsilon, 2))
        # print('完成 Step 1: 生成训练数据 和 测试数据')

        # Step 1.1: 学习new dt
        # generate_raw_data(version, metrics, metrics_type_map, round(epsilon*0.1, 2))
        # print('完成 Step 1: 生成训练数据 和 测试数据')

        # Step 2.1: 生成决策树预处理数据
        # flag21 = generate_prep_data(version, metrics, metrics_type_map, round(epsilon-epsilon*0.1, 2))
        # print(f'{flag21} Step 2.1: 生成决策树预处理数据')

        # Step 2.2: 决策树训练 ---- 依赖于一个需要特定环境的 py 库
        # decision_tree_train(version, metrics, metrics_type_map, round(epsilon-epsilon*0.1, 2))

        # Step 2.3: 决策树优化
        # decision_tree_finetune(version, metrics, metrics_type_map)

        # Step 2.4: 特征分析
        # featureAnalysis(version, metrics, metrics_type_map)

        # # Step 3: 结果评估
        # output_evaluation(version, metrics, metrics_type_map, epsilon)

        # # Step 3.1: 新结果评估
    # new_evaluation(version, ['Min_element_significance_S', 'MSE_value_C'], metrics_type_map, 0.45)

    end = time.time()
    print('运行时间: ', end - start)